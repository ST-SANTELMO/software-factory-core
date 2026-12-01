// What the Explorations pages show: the list (being explored, with what the
// canvas holds and one line from the kobold; waiting; handed off and
// dropped) and one exploration with its board, its prototypes as they run,
// their tests, and the conversation.

import type { HandingOff } from "./handing-off.ts";
import {
  type Board,
  type DoingKind,
  type Estimate,
  type Exploration,
  type Face,
  faceOf,
  type Heard,
  type KobbleStore,
  type PersonaTest,
  type PlanCard,
  type Thing,
} from "@software-factory/core";

import type { TestsPlug } from "../../plugs/tests.ts";
import type { PersonasPlug } from "../../plugs/personas.ts";
import type { BoardIdea } from "../../plugs/work.ts";
import type { VersionRun } from "../../prototypes/mode.ts";

import { STEP_MARK } from "../../coach/kept-steps.ts";
import { completed } from "./board-things.ts";
import { type AreaState, areasOf, cardSpec, hasCard } from "./card.ts";

const specOf = (card: PlanCard | null, board: Board) =>
  hasCard(card) ? cardSpec(card, board) : null;
import type { TalkView } from "./talk-view.ts";

type PersonaTag = { id: string; name: string; face: Face };

export type ExplorationRow = Pick<
  Exploration,
  "id" | "title" | "status" | "problem" | "work"
> & {
  personas: PersonaTag[];
  signals: number;
  // The board in small, for its preview: each thing's kind, a few of its
  // own words, whether it is agreed, and the arrows.
  things: { id: string; kind: Thing["kind"]; agreed: boolean; label: string }[];
  links: { from: string; to: string }[];
  // What is next, in one line from the kobold; none when it has nothing.
  line: string | null;
  // What the kobold is busy with here right now (making a prototype,
  // thinking), or null.
  busy: string | null;
  // The version Tinker makes here right now, what it does and since when
  // (the sidebar's "Your kobolds" shows Tinker while it works), or null.
  making: {
    version: string;
    doing: DoingKind | null;
    since: string | null;
  } | null;
  // Kept for later: the builder's estimate, since when it waits, and how
  // many cards it can be split into (0: none).
  kept: { estimate: Estimate; since: string; parts: number } | null;
  // How far each part of the plan card is (card.ts).
  areas: Record<"product" | "uiux" | "tech", AreaState>;
};

export type ExplorationsView = {
  exploring: ExplorationRow[];
  waiting: ExplorationRow[];
  // Agreed, but longer to build than the team's limit: Build now, or
  // explore it again.
  later: ExplorationRow[];
  done: ExplorationRow[];
  // The board's ideas (its Backlog) nobody explores yet: they wait here,
  // not on the Factory page.
  fromBoard: BoardIdea[];
};

// A prototype's last persona test, in short.
export type TestResult = {
  id: string;
  status: PersonaTest["status"];
  steps: number;
  asExpected: number;
  persona: string;
};

export type ExplorationPage = {
  exploration: Exploration;
  personas: PersonaTag[];
  // What it heard, from its own copy, with each persona's name and face.
  heard: (Heard & { personaName: string | null; personaFace: Face | null })[];
  board: Board;
  runs: VersionRun[];
  // Whether a prototype can run here (the project names a start command):
  // without one, the board does not start its prototype by itself.
  canRun: boolean;
  tests: Record<string, TestResult | null>;
  talk: TalkView;
  // Being handed off: since when, and what the spec writer does now.
  handingOff: HandingOff | null;
  // Prototypes never made (their copy could not be made): Hand off does
  // not wait for them (unmade.ts).
  unmade: string[];
  // The plan card the kobold writes while the team talks; none yet.
  card: PlanCard | null;
  // The card as the issue the builder gets (Markdown with Mermaid); none
  // while nothing is written.
  spec: string | null;
};

// The personas an exploration is for, as Personas has them (none while it
// is not installed).
function tagsOf(personas: PersonasPlug | null, ids: string[]): PersonaTag[] {
  return ids.flatMap((id) => {
    const persona = personas?.get(id) ?? null;
    return persona ? [{ id, name: persona.name, face: faceOf(persona) }] : [];
  });
}

// The kobold's line: the agreed prototype can be handed off, or the last
// question it asked.
function lineOf(board: Board, talk: TalkView): string | null {
  const agreed = board.things.find(
    (one) => one.kind === "prototype" && one.agreed,
  );
  if (agreed?.kind === "prototype")
    return `${agreed.key} is agreed. You can hand it off.`;
  const said = (
    talk.messages.findLast((m) => m.from === "kobold")?.text ?? ""
  ).replace(new RegExp(STEP_MARK, "g"), "");
  const question = said
    .split(/(?<=[.!?])\s+/)
    .findLast((sentence) => sentence.trim().endsWith("?"));
  return question?.trim() ?? null;
}

export function explorationsView(
  store: KobbleStore,
  talk: (id: string) => TalkView,
  runs: (id: string) => VersionRun[] = () => [],
  ideas: BoardIdea[] = [],
  personas: PersonasPlug | null = null,
): ExplorationsView {
  const linked = new Set(
    store
      .all("explorations")
      .flatMap((one) => [one.issue, one.work])
      .filter((number): number is number => typeof number === "number"),
  );
  const rows = store.all("explorations").map((exploration) => {
    const board = completed(exploration, store.board(exploration.id));
    return {
      id: exploration.id,
      title: exploration.title,
      status: exploration.status,
      problem: exploration.problem,
      work: exploration.work,
      personas: tagsOf(personas, exploration.personas),
      signals: exploration.signals.length,
      // Pen marks are on a card, not cards of their own.
      things: board.things
        .filter((thing) => thing.kind !== "mark")
        .map((thing) => ({
          id: thing.id,
          kind: thing.kind,
          agreed: thing.agreed,
          label: labelOf(thing, exploration.problem),
        })),
      links: board.links.map(({ from, to }) => ({ from, to })),
      line:
        exploration.status === "exploring"
          ? lineOf(board, talk(exploration.id))
          : null,
      busy: busyWith(talk(exploration.id), runs(exploration.id)),
      making: makingOf(runs(exploration.id)),
      kept: exploration.later
        ? {
            estimate: exploration.later.estimate,
            since: exploration.later.since,
            parts: exploration.later.parts?.length ?? 0,
          }
        : null,
      areas: areasOf(store.card(exploration.id)),
    };
  });
  return {
    exploring: rows.filter((row) => row.status === "exploring"),
    waiting: rows.filter((row) => row.status === "waiting"),
    later: rows.filter((row) => row.status === "later"),
    done: rows.filter((row) => ["handed-off", "dropped"].includes(row.status)),
    fromBoard: ideas.filter((idea) => !linked.has(idea.number)),
  };
}

export function explorationPage(
  store: KobbleStore,
  exploration: Exploration,
  more: {
    runs: VersionRun[];
    canRun: boolean;
    talk: TalkView;
    handingOff: HandingOff | null;
    unmade: string[];
    // Who it is for (Personas' plug), and its prototypes' tests (Testing's).
    personas: PersonasPlug | null;
    testing: TestsPlug | null;
  },
): ExplorationPage {
  const board = completed(exploration, store.board(exploration.id));
  const tests =
    more.testing?.of(
      board.things.flatMap((made) =>
        made.kind === "prototype" ? made.tests : [],
      ),
    ) ?? [];

  return {
    exploration,
    personas: tagsOf(more.personas, exploration.personas),
    heard: exploration.heard.map((one) => {
      const persona = one.persona
        ? (more.personas?.get(one.persona) ?? null)
        : null;
      return {
        ...one,
        personaName: persona?.name ?? null,
        personaFace: persona ? faceOf(persona) : null,
      };
    }),
    board,
    runs: more.runs,
    canRun: more.canRun,
    tests: Object.fromEntries(
      board.things.flatMap((made) => {
        if (made.kind !== "prototype") return [];
        const last = tests.find((test) => test.id === made.tests.at(-1));
        return [[made.key, last ? resultOf(last) : null]];
      }),
    ),
    talk: more.talk,
    handingOff: more.handingOff,
    unmade: more.unmade,
    card: store.card(exploration.id),
    spec: specOf(store.card(exploration.id), board),
  };
}

function resultOf(test: PersonaTest): TestResult {
  return {
    id: test.id,
    status: test.status,
    steps: test.steps.length,
    asExpected: test.steps.filter((step) => step.asExpected).length,
    persona: test.persona,
  };
}

// A thing's own words, short enough for the preview.
function labelOf(thing: Thing, problem: string): string {
  const words = (() => {
    switch (thing.kind) {
      case "problem":
        return problem;
      case "heard":
        return "What we heard";
      case "note":
        return thing.text;
      case "choice":
        return thing.title;
      case "prototype":
        return `${thing.key}: ${thing.name}`;
      case "diagram":
      case "picture":
      case "file":
      case "link":
        return thing.title;
      case "sketch":
      case "mark":
        return "Drawing";
    }
  })();
  const plain = plainWords(words);
  return plain.length > 60 ? `${plain.slice(0, 57).trimEnd()}…` : plain;
}

// Markdown's marks taken out (bold, code, headings, list bullets, a link's
// address), so a cut never leaves half a mark; one line.
export function plainWords(text: string): string {
  const lines = text.split("\n").map((line) => {
    const bare = line.trimStart();
    const start = ["#", "-", "*", "+", ">"].find((mark) =>
      bare.startsWith(`${mark} `),
    );
    return start ? bare.slice(bare.indexOf(" ") + 1) : bare.replace(/^#+ /, "");
  });
  return linksAsWords(lines.join(" "))
    .replaceAll("**", "")
    .replaceAll("__", "")
    .replaceAll("`", "")
    .replaceAll(/\s+/g, " ")
    .trim();
}

// [words](address) → words.
function linksAsWords(text: string): string {
  let out = "";
  let at = 0;
  for (;;) {
    const middle = text.indexOf("](", at);
    const open = middle < 0 ? -1 : text.lastIndexOf("[", middle);
    const close = middle < 0 ? -1 : text.indexOf(")", middle);
    if (open < at || close < 0) return out + text.slice(at);
    out += text.slice(at, open) + text.slice(open + 1, middle);
    at = close + 1;
  }
}

// The version being made in one exploration, as Tinker's name tag needs it.
function makingOf(runs: VersionRun[]): ExplorationRow["making"] {
  const run = runs.find((one) => one.making);
  if (!run) return null;
  return { version: run.version, doing: run.doing, since: run.since };
}

// What the kobold is busy with in one exploration.
function busyWith(talk: TalkView, runs: VersionRun[]): string | null {
  const making = runs.find((run) => run.making);
  if (making) return `Making prototype ${making.version}`;
  if (talk.writing !== null || talk.doing !== null) return "Thinking";
  return null;
}
