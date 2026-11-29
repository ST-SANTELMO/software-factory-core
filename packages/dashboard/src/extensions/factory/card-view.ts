// What a card's panel says, worked out from the board's column and the
// factory's notes on the card: the one status line, each builder note as one
// short line, and the question that waits for the owner. Kept apart from the
// components so it is checked on its own.

import type { TFunction } from "i18next";

import type { CardPanel } from "../../api/schemas/factory.ts";
import { ENGLISH } from "../../i18n/messages.ts";

export type Said = CardPanel["said"][number];

// The board's columns, which the page already knows a card by.
export type Place = "todo" | "building" | "review" | "done";

// The builder works a card in up to three sessions in a row.
export const SESSIONS = 3;

// Where a card is, for the icon beside the status line.
export type Where = "building" | "asking" | "review" | "done" | "other";

// The notes that wait for an answer or a decision from the owner.
const ASKS: readonly string[] = [
  "question",
  "blocked",
  "failed",
  "out-of-sessions",
];

const isAsk = (one: Said) =>
  one.by === "factory" && one.note !== null && ASKS.includes(one.note);

// The question the owner has not answered: the factory's last word asks, and
// nobody has written since.
export function openAsk(said: Said[]): Said | null {
  const at = said.findLastIndex((one) => one.by === "factory");
  const one = said[at];
  if (!one || !isAsk(one)) return null;
  return said.slice(at + 1).some((later) => later.by === "person") ? null : one;
}

// Which session of the builder's a note closes, or the next one: the
// "progress" notes since the last start, counted.
function sessionAt(said: Said[], before: number): number {
  const earlier = said.slice(0, before);
  const started = earlier.findLastIndex((one) => one.note === "started");
  const done = earlier
    .slice(started + 1)
    .filter((one) => one.note === "progress").length;
  return done + 1;
}

// One short line for a builder note, in words that never repeat the note's
// own text: which session of three it finished, what kind of word it was.
export function noteLine(
  said: Said[],
  at: number,
  m: TFunction = ENGLISH,
): string {
  const one = said[at];
  if (!one?.note) return "";
  if (one.note === "progress")
    return m("factory.note.progress", {
      n: Math.min(sessionAt(said, at), SESSIONS),
      of: SESSIONS,
    });
  return m(`factory.note.${NOTE_WORDS[one.note] ?? "other"}`);
}

// The note kinds the factory writes (server: builder/protocol.ts) and the
// key of the line each gets; the others read as "Update".
type NoteKey =
  | "question"
  | "planAgreed"
  | "blocked"
  | "failed"
  | "started"
  | "movedBack"
  | "reviewReady"
  | "fixed"
  | "checksFailed"
  | "outOfSessions"
  | "paused"
  | "replied"
  | "didItWork"
  | "byHand"
  | "other";
const NOTE_WORDS: Record<string, NoteKey | undefined> = {
  question: "question",
  "plan-agreed": "planAgreed",
  blocked: "blocked",
  failed: "failed",
  started: "started",
  "moved-back": "movedBack",
  "review-ready": "reviewReady",
  fixed: "fixed",
  "checks-failed": "checksFailed",
  "out-of-sessions": "outOfSessions",
  paused: "paused",
  replied: "replied",
  "did-it-work": "didItWork",
  "by-hand": "byHand",
};

type StatusKey =
  | "building"
  | "backInTodo"
  | "asking"
  | "blocked"
  | "failed"
  | "outOfSessions"
  | "checksFailed"
  | "reviewReady"
  | "fixed"
  | "planAgreed"
  | "movedBack"
  | "paused"
  | "byHand"
  | "done"
  | "todo"
  | "planned"
  | "notPlanned";

// What the factory's last note says about where the card is.
const BY_NOTE: Record<string, [StatusKey, Where] | undefined> = {
  question: ["asking", "asking"],
  blocked: ["blocked", "asking"],
  failed: ["failed", "other"],
  "out-of-sessions": ["outOfSessions", "asking"],
  "checks-failed": ["checksFailed", "other"],
  "review-ready": ["reviewReady", "review"],
  fixed: ["fixed", "review"],
  "moved-back": ["movedBack", "other"],
  paused: ["paused", "other"],
  "by-hand": ["byHand", "other"],
};

// Where the card is on the board, when no note says more.
const BY_PLACE: Partial<Record<Place, [StatusKey, Where]>> = {
  review: ["reviewReady", "review"],
  todo: ["todo", "other"],
};

type Card = {
  place: Place | null;
  building: boolean;
  // Whether the card carries an agreed plan.
  planned: boolean;
  said: Said[];
};

// The factory's last note on a card, and whether the owner wrote after it.
function lastNoteOf(said: Said[]): { note: string | null; answered: boolean } {
  const at = said.findLastIndex((one) => one.note !== null);
  return {
    note: said[at]?.note ?? null,
    answered: said.slice(at + 1).some((one) => one.by === "person"),
  };
}

// Building: which session of the builder's it is in.
function buildingOf(
  said: Said[],
): [StatusKey, Where, { n: number; of: number }] {
  const n = Math.min(sessionAt(said, said.length), SESSIONS);
  return ["building", "building", { n, of: SESSIONS }];
}

function choose(card: Card): [StatusKey, Where, { n: number; of: number }?] {
  const { place, said } = card;
  if (place === "done") return ["done", "done"];
  const { note, answered } = lastNoteOf(said);
  const asks = note !== null && ASKS.includes(note);
  // A question nobody answered yet comes first, in whichever column.
  if (asks && !answered) return BY_NOTE[note] ?? ["asking", "asking"];
  if (card.building || place === "building") return buildingOf(said);
  // The owner answered the builder's last word: the card is back in To do.
  if (asks) return ["backInTodo", "other"];
  return (
    told(note, place) ?? [card.planned ? "planned" : "notPlanned", "other"]
  );
}

// What the last note says, else the column the card is in, else that the
// plan is agreed.
function told(
  note: string | null,
  place: Place | null,
): [StatusKey, Where] | undefined {
  if (note && BY_NOTE[note]) return BY_NOTE[note];
  if (place && BY_PLACE[place]) return BY_PLACE[place];
  return note === "plan-agreed" ? ["planAgreed", "other"] : undefined;
}

// The one plain line at the top of a card: where it is.
export function statusOf(
  card: Card,
  m: TFunction = ENGLISH,
): { words: string; where: Where } {
  const [key, where, params] = choose(card);
  return { words: m(`factory.status.${key}`, params), where };
}
