// What a person does with an exploration: start one that waits, make a new
// one for an idea of the team's, drop it, agree to a prototype (or take it
// back), and hand off the agreed prototype: handoff.md beside it and a
// GitHub issue on the connected board with the problem, the agreed
// prototype's branch and what was learned.

import {
  type Board,
  type Exploration,
  type KobbleStore,
  titleOf,
} from "@software-factory/core";
import { z } from "zod";

import type { Cards } from "../../cards/cards.ts";
import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { PastBuild } from "../../plugs/work.ts";
import { type PlanGap, planGap } from "./card.ts";
import { chosenVariant, handoffText, type Made } from "./handoff-text.ts";
import {
  cardText,
  type HandedOff,
  keepForLater,
  withoutLater,
  writeEstimated,
  type Written,
} from "./later.ts";
import type { SpecWriter } from "./spec-writer.ts";
import { handOffSplit } from "./split.ts";
import { Refused } from "../../refused.ts";

export function explorationOf(store: KobbleStore, id: string): Exploration {
  const exploration = store.get("explorations", id);
  if (!exploration) throw new Refused(`There is no exploration “${id}”.`);
  return exploration;
}

// Not done with yet: waiting, explored, or kept for later.
function open(store: KobbleStore, id: string): Exploration {
  const exploration = explorationOf(store, id);
  if (!["waiting", "exploring", "later"].includes(exploration.status))
    throw new Refused(`${id} is ${exploration.status} already.`);
  return exploration;
}

// Start: a waiting exploration is explored now. True when it just started.
export function startExploration(store: KobbleStore, id: string): boolean {
  const exploration = open(store, id);
  if (exploration.status !== "waiting") return false;
  store.put("explorations", { ...exploration, status: "exploring" });
  return true;
}

const newSchema = z.object({
  title: z.string().trim().min(1, "Say what to explore."),
  problem: z.string().trim().default(""),
  persona: z.string().optional(),
  // A Backlog issue of the board it starts from.
  issue: z.number().int().positive().optional(),
});

// New exploration: a team idea, no signal needed; it waits to be started.
// The persona it is for, when one is named, must be there (Personas'
// plug).
export function newExploration(
  store: KobbleStore,
  body: unknown,
  personas: PersonasPlug | null,
  now: Date = new Date(),
): Exploration {
  const parsed = newSchema.safeParse(body);
  if (!parsed.success)
    throw new Refused(parsed.error.issues.map((i) => i.message).join(" "));
  const { title, problem, persona, issue } = parsed.data;
  if (persona && !personas?.get(persona))
    throw new Refused(`There is no persona “${persona}”.`);
  const taken = issue
    ? store.all("explorations").find((one) => one.issue === issue)
    : undefined;
  if (taken)
    throw new Refused(`#${String(issue)} is explored already, in ${taken.id}.`);
  return store.put("explorations", {
    id: store.nextId("explorations"),
    title: titleOf(title),
    status: "waiting",
    personas: persona ? [persona] : [],
    signals: [],
    heard: [],
    problem: problem || title,
    created: now.toISOString(),
    work: null,
    ...(issue ? { issue } : {}),
  });
}

// Another idea, parked by the kobold from an exploration: waiting, as a New
// exploration is; what the kobold is told.
export function parkIdea(
  on: { store: () => KobbleStore; onChange: () => void },
  idea: { title: string; problem: string },
): string {
  const parked = newExploration(on.store(), idea, null);
  on.onChange();
  return `Parked ${parked.id} “${parked.title}”, waiting in Explorations.`;
}

// A fresh exploration, opened at once on its canvas: the team says its idea
// to the kobold there, who names it. One the team opened and left without
// a word is opened again instead of making another.
export function freshExploration(
  store: KobbleStore,
  now: Date = new Date(),
): Exploration {
  const untouched = store
    .all("explorations")
    .find(
      (one) =>
        one.status === "exploring" &&
        !one.problem &&
        one.signals.length === 0 &&
        !one.issue &&
        store.conversation(one.id).messages.length === 0,
    );
  if (untouched) return untouched;
  return store.put("explorations", {
    id: store.nextId("explorations"),
    title: NEW_TITLE,
    status: "exploring",
    personas: [],
    signals: [],
    heard: [],
    problem: "",
    created: now.toISOString(),
    work: null,
  });
}

export const NEW_TITLE = "New idea";

export function dropExploration(store: KobbleStore, id: string): Exploration {
  return store.put("explorations", { ...open(store, id), status: "dropped" });
}

// Hand off: the agreed prototype becomes a GitHub issue on the connected
// board, its first column; handoff.md says the same. An idea that changes no
// screen (how the builder works, a rule) needs no prototype: then the
// board's agreed choices, notes and diagrams are what is handed off. A
// board with a prototype on it hands off that prototype, agreed and with
// its variant, or nothing: a prototype the team worked on is never dropped
// on the way to the builder. The board is read again before the card is
// made, so an agreement that changed meanwhile is never lost. A prototype
// that was never made (unmade.ts) is left out: nothing in it to build from.
// The spec ends with an estimate of the builder's time (estimate.ts): over
// the team's limit, no card is made yet; the exploration is kept for later
// with its spec, and handing it off again (Build now) makes the card from
// that spec, written again only when the board's agreement changed since.
export async function handOff(
  store: KobbleStore,
  id: string,
  cards: () => Cards,
  // Writes the spec the card gets; the short summary when there is none or
  // it cannot.
  write?: SpecWriter,
  more: HandOffMore = {},
): Promise<HandedOff> {
  const exploration = open(store, id);
  const agreed = madeToHandOff(
    store.board(id),
    more.unmade,
    planGap(store.card(id)),
  );
  const connected = cards();
  const written = await specOf(store, exploration, agreed, write, more);
  const later = keepForLater(
    store,
    exploration,
    written,
    agreedOf(agreed),
    more,
  );
  if (later) return later;
  more.onCard?.();
  if (more.split && exploration.status === "later")
    return handOffSplit(store, connected, exploration, agreed?.key);
  const text = cardText(written, exploration, agreed?.key);
  // Handed off agreed: straight to To do, the go-ahead to build it. An
  // exploration of a Backlog issue fills in that issue instead.
  const card = await handedOffCard(store, connected, exploration, text);
  store.saveHandoff(
    id,
    `# ${exploration.title}\n\n${text}\n\nHanded off as #${String(card.number)}.\n`,
  );
  // Read again: the issue was remembered on it while the card was made.
  store.put("explorations", {
    ...withoutLater(explorationOf(store, id)),
    status: "handed-off",
    work: card.number,
  });
  const { estimate } = written;
  return { later: false, issue: card.number, url: card.url, estimate };
}

type HandOffMore = {
  // The agreed prototype's tests (Testing's plug); none while Testing is
  // not installed.
  testing?: TestsPlug | null;
  // The board's prototypes never made (unmade.ts).
  unmade?: (board: Board) => string[];
  // The last cards the builder built (the Factory's plug), to estimate by.
  past?: () => Promise<PastBuild[]>;
  // Minutes of building over which it is kept for later; 0 or none never.
  limit?: number;
  now?: Date;
  // Told when the card is to be made (not when it is kept for later).
  onCard?: () => void;
  // Kept for later with parts: handed off as their cards (split.ts).
  split?: boolean;
};

// The spec kept for later, when the board's agreement is still the same;
// otherwise written now, refused when the agreement changed meanwhile.
async function specOf(
  store: KobbleStore,
  exploration: Exploration,
  agreed: Made | undefined,
  write: SpecWriter | undefined,
  more: HandOffMore,
): Promise<Written> {
  const kept = exploration.later;
  if (kept?.agreed === agreedOf(agreed)) return kept;
  const board = store.board(exploration.id);
  const tests = more.testing?.of(agreed?.tests ?? []) ?? [];
  const summary = handoffText(exploration, board, agreed, tests);
  const written = await writeEstimated(
    write,
    {
      exploration,
      summary,
      limit: more.limit ?? 0,
      ...(agreed ? { branch: agreed.branch } : {}),
    },
    more.past,
  );
  const now = madeToHandOff(
    store.board(exploration.id),
    more.unmade,
    planGap(store.card(exploration.id)),
  );
  if (agreedOf(now) !== agreedOf(agreed))
    throw new Refused(
      "What is agreed on the board changed while the spec was written: hand it off again.",
    );
  return written;
}

// The prototype handed off: the agreed one, with its variant when it has
// several; none for a board without a prototype (or only ones never made).
// The plan goes as the kobold wrote it, once Product, UI/UX and Tech each
// say something and no line waits on the kobold; an exploration with no
// plan at all (an older one) needs a choice picked on its board. Anything
// else is refused, saying what is missing.
export function prototypeToHandOff(
  board: Board,
  unmade: string[] = [],
  plan: PlanGap | null = "empty",
): Made | undefined {
  if (plan === "questioned")
    throw new Refused(
      "Doodle has not answered what the team asked about in the plan yet.",
    );
  const made = board.things.filter(
    (one): one is Made => one.kind === "prototype" && !unmade.includes(one.key),
  );
  const agreed = made.find((one) => one.agreed);
  if (made.length > 0 && !agreed) throw agreeFirst(made);
  if (agreed) return withVariant(agreed);
  if (plan === "missing")
    throw new Refused(
      "The plan still needs Product, UI/UX and Tech: talk them through with Doodle first.",
    );
  if (plan === "empty" && !board.things.some(picked))
    throw new Refused(
      "Nothing is decided yet: pick an option on the board, or talk the plan through with Doodle.",
    );
  return undefined;
}

// The agreed prototype, refused while its variant is still to be chosen.
function withVariant(agreed: Made): Made {
  if ((agreed.variants?.length ?? 0) > 1 && !chosenVariant(agreed))
    throw new Refused(
      `Say which variant of prototype ${agreed.key} is to be built first.`,
    );
  return agreed;
}

// A choice the team picked.
function picked(thing: Board["things"][number]): boolean {
  return thing.kind === "choice" && thing.chosen !== null;
}

// No prototype agreed on: which to agree, or to have Doodle take them off.
function agreeFirst(made: Made[]): Refused {
  const them = made.length === 1 ? "it" : "them";
  return new Refused(
    `Pick the prototype to build first (${made.map((one) => one.key).join(", ")}), with its variant: the builder builds from it. If the team does not want ${them} built (a broken first version, say), have Doodle take ${them} off the board.`,
  );
}

// The prototype handed off, leaving out those never made.
function madeToHandOff(
  board: Board,
  unmade: ((board: Board) => string[]) | undefined,
  plan: PlanGap | null,
): Made | undefined {
  return prototypeToHandOff(board, unmade ? unmade(board) : [], plan);
}

function agreedOf(made: Made | undefined): string {
  return made ? `${made.key}/${chosenVariant(made)?.key ?? ""}` : "";
}

// The card of a hand-off. The issue is remembered on the exploration (its
// `issue`, as for one that started from a Backlog issue) the moment it is
// made, before it goes on the board, so a hand-off that fails in between
// carries on with that issue when tried again, never making a second one.
// The issue stays on the exploration after the hand-off, as the card it is.
async function handedOffCard(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  text: string,
): Promise<{ number: number; url: string }> {
  if (!exploration.issue)
    return cards.create(exploration.title, text, "todo", (made) => {
      store.put("explorations", {
        ...explorationOf(store, exploration.id),
        issue: made.number,
      });
    });
  await cards.bring(exploration.issue);
  await cards.writePlan(exploration.issue, text);
  await cards.move(exploration.issue, "todo");
  const { url } = await cards.show(exploration.issue);
  return { number: exploration.issue, url };
}

// The exploration's title or problem, as the kobold renames it.
export function renameExploration(
  store: KobbleStore,
  id: string,
  { title, problem }: { title?: string; problem?: string },
): void {
  const exploration = open(store, id);
  store.put("explorations", {
    ...exploration,
    title: title?.trim() || exploration.title,
    problem: problem?.trim() || exploration.problem,
  });
}
