// Where the Flow tab draws the build line: To do, the steps in order left to
// right (a little more room where a phase ends), Review; each fixer under
// the step it fixes; the phases' names above their steps. The arrows: along
// the line, down from a step to its fixer and back, and over the top from a
// step back to the one a failure returns to. Kept apart from the chart so it
// is checked on its own.

import type { FlowPhase, FlowStep, FlowView } from "@/api/schemas/flow";

export const DOT = 52;
export const NODE_WIDTH = 120;
const STEP_X = 136;
const PHASE_GAP = 36;
const FIXER_Y = 140;
export const PHASE_Y = -64;

export const FROM_TODO = "from-todo";
export const TO_REVIEW = "to-review";

export type Side = "t" | "b" | "l" | "r";

export type FlowSpot = {
  id: string;
  // The step drawn there; none for To do and Review.
  step: FlowStep | null;
  x: number;
  y: number;
};

export type FlowLink = {
  from: string;
  to: string;
  out: Side;
  into: Side;
  // What a failure is, on an arrow it takes ("conflict", "bug · ≤2").
  label: string | null;
  fail: boolean;
  // How far an arrow over the top goes up.
  offset: number | null;
};

export type PhaseSpan = { phase: FlowPhase; from: number; to: number };

export type FlowLayout = {
  spots: FlowSpot[];
  links: FlowLink[];
  phases: PhaseSpan[];
};

const along = (from: string, to: string): FlowLink => ({
  from,
  to,
  out: "r",
  into: "l",
  label: null,
  fail: false,
  offset: null,
});

// To do, the steps and Review in a row, and the phases they make.
function row(line: FlowStep[]) {
  const spots: FlowSpot[] = [{ id: FROM_TODO, step: null, x: 0, y: 0 }];
  const phases: PhaseSpan[] = [];
  let x = STEP_X;
  for (const step of line) {
    const last = phases.at(-1);
    if (last?.phase === step.phase) last.to = x + NODE_WIDTH;
    else {
      if (last) x += PHASE_GAP;
      phases.push({ phase: step.phase, from: x, to: x + NODE_WIDTH });
    }
    spots.push({ id: step.id, step, x, y: 0 });
    x += STEP_X;
  }
  spots.push({ id: TO_REVIEW, step: null, x: x + PHASE_GAP / 2, y: 0 });
  return { spots, phases };
}

// Each fixer under its step: down when the step fails, back when fixed.
function fixersOf(view: FlowView, spots: FlowSpot[]) {
  return view.fixers.flatMap((fixer) => {
    const fixed = spots.find((spot) => spot.id === fixer.fixes?.step);
    if (!fixed || !fixer.fixes) return [];
    const rounds =
      fixer.fixes.rounds > 1 ? ` · ≤${String(fixer.fixes.rounds)}` : "";
    return [
      {
        spot: { id: fixer.id, step: fixer, x: fixed.x, y: FIXER_Y },
        links: [
          {
            ...along(fixed.id, fixer.id),
            out: "b" as const,
            into: "t" as const,
            label: `${fixer.fixes.when}${rounds}`,
            fail: true,
          },
          {
            ...along(fixer.id, fixed.id),
            out: "l" as const,
            into: "l" as const,
          },
        ],
      },
    ];
  });
}

// A failure that goes back to an earlier step: over the top, each a little
// higher than the one before.
function backLinks(line: FlowStep[]): FlowLink[] {
  const ids = new Set(line.map((step) => step.id));
  return line
    .filter((step) => step.fail?.back && ids.has(step.fail.back))
    .map((step, index) => ({
      ...along(step.id, step.fail?.back ?? ""),
      out: "t",
      into: "t",
      label: `${step.fail?.when ?? ""} · ≤${String(step.fail?.rounds ?? 1)}`,
      fail: true,
      offset: 34 + index * 18,
    }));
}

export function flowLayout(view: FlowView): FlowLayout {
  const { spots, phases } = row(view.line);
  const ids = spots.map((spot) => spot.id);
  const fixers = fixersOf(view, spots);
  return {
    spots: [...spots, ...fixers.map((one) => one.spot)],
    links: [
      ...ids.slice(1).map((to, index) => along(ids[index] ?? "", to)),
      ...fixers.flatMap((one) => one.links),
      ...backLinks(view.line),
    ],
    phases,
  };
}

// Whether the builder can stop on this step and ask the owner: at once, or
// once the rounds back are used up.
export const asksOwner = (step: FlowStep) => step.fail !== null;

// What a step's failure does, in the order the panel says it.
export function outcomesOf(
  step: FlowStep,
  view: FlowView,
): { when: string; to: string | null; rounds: number | null }[] {
  const all = [...view.line, ...view.fixers];
  const nameOf = (id: string) => all.find((one) => one.id === id)?.name ?? id;
  const fixers = view.fixers
    .filter((fixer) => fixer.fixes?.step === step.id)
    .map((fixer) => ({
      when: fixer.fixes?.when ?? "",
      to: fixer.name,
      rounds: fixer.fixes?.rounds ?? null,
    }));
  const fail = step.fail
    ? [
        {
          when: step.fail.when,
          to: step.fail.back ? nameOf(step.fail.back) : null,
          rounds: step.fail.rounds,
        },
      ]
    : [];
  return [...fixers, ...fail];
}
