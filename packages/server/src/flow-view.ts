// The build line as the page shows it (Factory › Flow): the steps of the
// installed extensions in order, the fixers beside them, and for each what
// it is, who does it (the runner or an agent), its skill, its limit and what
// a failure does (core flow.ts).

import {
  type Extension,
  type FlowPhase,
  FLOW_ICONS,
  orderFlow,
  type PlacedStep,
} from "@software-factory/core";

export type FlowStepView = {
  id: string;
  name: string;
  about: string;
  phase: FlowPhase;
  who: "runner" | "agent";
  icon: (typeof FLOW_ICONS)[number];
  // The extension that adds it.
  by: string;
  skill: string | null;
  does: string[];
  limit: string | null;
  // What a failure does: back to a step (up to `rounds` times), or ask.
  fail: { when: string; back: string | null; rounds: number | null } | null;
  // For a fixer: the step it fixes, when, and how many rounds.
  fixes: { step: string; when: string; rounds: number } | null;
  // The name of the step it takes the place of.
  replaces: string | null;
};

export type FlowView = { line: FlowStepView[]; fixers: FlowStepView[] };

function failOf(step: PlacedStep): FlowStepView["fail"] {
  const fail = step.fail;
  if (!fail) return null;
  if ("back" in fail)
    return { when: fail.when, back: fail.back, rounds: fail.rounds };
  return { when: fail.when, back: null, rounds: null };
}

function stepView(step: PlacedStep, all: PlacedStep[]): FlowStepView {
  return {
    id: step.id,
    name: step.name,
    about: step.about,
    phase: step.phase,
    who: step.who,
    icon: step.icon,
    by: step.by,
    skill: step.skill ?? null,
    does: step.does,
    limit: step.limit ?? null,
    fail: failOf(step),
    fixes: step.fixes ?? null,
    replaces: all.find((one) => one.id === step.replaces)?.name ?? null,
  };
}

export function flowView(installed: Extension[]): FlowView {
  const all = installed.flatMap((extension) =>
    extension.flow.map((step) => ({ ...step, by: extension.id })),
  );
  const { line, fixers } = orderFlow(installed);
  return {
    line: line.map((step) => stepView(step, all)),
    fixers: fixers.map((step) => stepView(step, all)),
  };
}
