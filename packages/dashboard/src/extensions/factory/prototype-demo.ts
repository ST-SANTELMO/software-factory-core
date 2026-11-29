// Prototype "Quieter factory messages": a made-up board and card, so the
// card's messages can be tried even where no board is connected. Everything
// here is made up. The number 9001 and up are made-up cards.

import type { CardPanel, FactoryView } from "@/api/schemas/factory";

import { DEMO_STATE, VARIANT } from "./prototype-switch";

export const DEMO_FIRST = 9001;

export const isDemo = (number: number) => number >= DEMO_FIRST;

const card = (
  number: number,
  title: string,
  more: Partial<FactoryView["columns"][number]["cards"][number]> = {},
): FactoryView["columns"][number]["cards"][number] => ({
  number,
  title,
  url: "",
  from: null,
  fix: false,
  type: "feature",
  pullRequest: null,
  pullRequestState: null,
  conflict: false,
  resolving: false,
  hint: false,
  ...more,
});

// ——— The made-up answer: the owner answers the builder's open question on
// #9001, in the card's panel or in the box above the columns; both do the
// same, here only in the made-up data (variant B).
export const DEMO_ASK = {
  about: "Show saved routes on the map",
  where: "Building: session 3 of 3 done, then it asked.",
  question:
    "Should a saved route show for every rider on a shared account, or only for the rider who saved it?",
  answers: [
    {
      key: "A",
      answer: "Only the rider who saved it",
      means: "Each rider sees their own saved routes.",
    },
    {
      key: "B",
      answer: "Every rider on the account",
      means: "A saved route is shared on the whole account.",
    },
  ],
  suggested: "A",
};

let answered: string | null = null;
const answerListeners = new Set<() => void>();

export function answerDemo(text: string): void {
  answered = text;
  answerListeners.forEach((listen) => {
    listen();
  });
  nudge();
}

export function useDemoAnswer(): string | null {
  return useSyncExternalStore(
    (listen) => {
      answerListeners.add(listen);
      return () => {
        answerListeners.delete(listen);
      };
    },
    () => answered,
  );
}

export function demoView(): FactoryView {
  return {
    connected: true,
    problem: null,
    read: "made-up",
    columns: [
      {
        id: "todo",
        title: "To do",
        cards: [
          ...(answered === null
            ? []
            : [card(9001, "Show saved routes on the map")]),
          card(9004, "Remind riders about a late pick-up"),
        ],
      },
      {
        id: "building",
        title: "Building",
        cards: [
          ...(answered === null
            ? [card(9001, "Show saved routes on the map")]
            : []),
          card(9002, "Let a rider rename a saved route", { type: "improvement" }),
        ],
      },
      {
        id: "review",
        title: "Review",
        cards: [
          card(9003, "Fix the wrong price on a long trip", {
            type: "bug",
            pullRequest: "#12",
            pullRequestState: "open",
          }),
        ],
      },
      { id: "done", title: "Done", cards: [] },
    ],
    // The builder's open question, in the box above the columns (variant B).
    waiting:
      VARIANT === "B" && answered === null && DEMO_STATE === "usual"
        ? [
            {
              number: 9001,
              title: "Show saved routes on the map",
              url: "",
              text: DEMO_ASK.question,
              ask: DEMO_ASK,
            },
          ]
        : [],
    stuck: [],
    builder: {
      on: true,
      working: answered === null ? "#9001" : "#9002",
      cards: answered === null ? [9001, 9002] : [9002],
      now:
        answered === null
          ? {
              9001: "Editing the saved routes layer",
              9002: "Reading the route store",
            }
          : { 9002: "Reading the route store" },
      trace: {
        9001: [
          "Getting started",
          "Reading src/map/map-page.tsx",
          "Editing src/map/saved-routes-layer.tsx",
          "Running the tests",
          "Editing src/map/toolbar.tsx",
        ],
        9002: ["Getting started", "Reading src/routes/route-store.ts"],
      },
    },
  };
}

type Said = CardPanel["said"][number];

const builder = (note: string, at: string, text: string): Said => ({
  by: "factory",
  author: "Kobble",
  note,
  at,
  text,
});
const person = (at: string, text: string): Said => ({
  by: "person",
  author: "Sam",
  note: null,
  at,
  text,
});

const REPORT = (n: number) =>
  `**Session ${String(n)} report**\n\nI read the map page and the saved-routes list, then:\n\n- added \`SavedRoutesLayer\` in \`src/map/saved-routes-layer.tsx\`\n- wired it to the existing route store\n- wrote 6 tests for the layer and its empty state\n\nWhat is left: the toggle in the map's toolbar and the legend. I changed 5 files in all (+212, −14). Nothing needed a migration.`;

const CHECKS =
  "**Checks**\n\n- format: passed\n- lint: passed\n- type check: passed\n- tests: **2 failed**, 148 passed\n  - `saved-routes-layer.test.tsx › hides the layer when the list is empty`\n  - `toolbar.test.tsx › keeps the toggle on after a reload`\n\nI am fixing the two tests and running the checks again.";

function usual(asking: boolean): Said[] {
  return [
    builder("plan-agreed", "2026-11-26T09:02:00Z", "The plan is agreed. Move it to To do to build it."),
    builder("started", "2026-11-26T10:15:00Z", "I started building this card."),
    builder("progress", "2026-11-26T10:48:00Z", REPORT(1)),
    builder("progress", "2026-11-26T11:20:00Z", REPORT(2)),
    builder("checks-failed", "2026-11-26T11:42:00Z", CHECKS),
    person("2026-11-26T12:05:00Z", "Please keep the saved routes in one colour, not one per route."),
    builder("progress", "2026-11-26T12:40:00Z", REPORT(3)),
    ...(asking
      ? [
          builder(
            "question",
            "2026-11-26T13:10:00Z",
            "**One question before I go on:** should a saved route show for every rider on a shared account, or only for the rider who saved it?\n\nI would suggest only the rider who saved it.",
          ),
        ]
      : []),
  ];
}

function long(): Said[] {
  const path =
    "/Users/someone/Documents/Workspace/a-very-long-folder-name/packages/dashboard/src/features/saved-routes/components/saved-routes-layer-with-legend.test.tsx";
  return [
    builder("started", "2026-11-26T10:15:00Z", "I started building this card."),
    builder(
      "progress",
      "2026-11-26T10:48:00Z",
      `**Session 1 report: reading ${path}**\n\nThe file ${path} does not match ${"supercalifragilisticexpialidocious".repeat(3)} in the store.`,
    ),
    person("2026-11-26T12:05:00Z", `See ${path} and ${"x".repeat(80)}`),
    builder("blocked", "2026-11-26T13:10:00Z", `I stopped: ${path} cannot be read.`),
  ];
}

function many(): Said[] {
  const out: Said[] = [builder("started", "2026-11-26T10:00:00Z", "I started building this card.")];
  for (let n = 1; n <= 14; n++) {
    out.push(builder("progress", `2026-11-26T${String(10 + (n % 12)).padStart(2, "0")}:30:00Z`, REPORT(n)));
    if (n % 5 === 0) out.push(builder("checks-failed", "2026-11-26T20:00:00Z", CHECKS));
    if (n % 7 === 0) out.push(person("2026-11-26T20:30:00Z", "Looks good so far, carry on."));
  }
  out.push(builder("out-of-sessions", "2026-11-27T08:00:00Z", "I used all my sessions and am not finished. Continue to give me more."));
  return out;
}

const STATUS: Record<string, string> = {
  question: "The coach asks you something about the plan",
  blocked: "The builder stopped and waits for your answer",
  "out-of-sessions": "Not finished after its sessions: continue to give it more",
};

export function demoPanel(number: number): CardPanel {
  const said =
    DEMO_STATE === "empty"
      ? []
      : DEMO_STATE === "long"
        ? long()
        : DEMO_STATE === "many"
          ? many()
          : usual(number === DEMO_FIRST);
  // Answered: the owner's words come after the question, the card is in To do.
  const done =
    answered !== null &&
    number === DEMO_FIRST &&
    said.at(-1)?.note === "question";
  if (done) said.push(person("2026-11-26T14:00:00Z", answered ?? ""));
  const last = said.findLast((one) => one.by === "factory")?.note ?? null;
  const view = demoView().columns.flatMap((column) => column.cards);
  const found = view.find((one) => one.number === number);
  return {
    number,
    title: found?.title ?? "A made-up card",
    url: "",
    column: done ? "todo" : "building",
    building: done ? false : number <= 9002,
    type: found?.type ?? null,
    about:
      "Riders save routes they ride often. Show them on the map in one colour, so a rider sees them without opening the list. *(Made-up card, to try how its messages read.)*",
    plan: null,
    status: (last && STATUS[last]) ?? "The builder is building it, session by session",
    said,
    pullRequest: null,
  };
}

// ——— The made-up work of the kobolds, for the left menu (variant B's
// "Your kobolds"): while the made-up board shows, Bolt builds #9001 and
// every 15 seconds one other kobold starts or stops a job.

import { useEffect, useSyncExternalStore } from "react";

type DemoNow = Partial<Record<string, string>>;

const STEPS: DemoNow[] = [
  {},
  { maker: "Version A: Editing" },
  {},
  { tester: "Living a few days as a rider" },
  {},
  { explorer: "Thinking: Saved routes" },
];

let on = false;
let step = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let current: DemoNow = {};
const listeners = new Set<() => void>();

function compute(): DemoNow {
  if (!on) return {};
  return {
    builder:
      answered === null
        ? "Building #9001 · Show saved routes on the map"
        : "Building #9002 · Let a rider rename a saved route",
    ...STEPS[step % STEPS.length],
  };
}

function nudge() {
  if (on) emit();
}

function emit() {
  current = compute();
  listeners.forEach((listen) => {
    listen();
  });
}

function setMadeUp(value: boolean) {
  if (on === value) return;
  on = value;
  step = 0;
  if (value) {
    timer = setInterval(() => {
      step += 1;
      emit();
    }, 15_000);
  } else if (timer) {
    clearInterval(timer);
    timer = null;
  }
  emit();
}

// The Factory page says whether it shows the made-up board.
export function useMadeUpBoard(made: boolean): void {
  useEffect(() => {
    setMadeUp(made);
    return () => {
      setMadeUp(false);
    };
  }, [made]);
}

// What the made-up kobolds do now (nothing outside the made-up board).
export function useDemoNow(): DemoNow {
  return useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => {
        listeners.delete(listen);
      };
    },
    () => current,
  );
}
