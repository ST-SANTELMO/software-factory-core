// The build line of the installed extensions: their steps in order, and the
// fixers beside it. Factory's steps come in the order it declares them; a
// step of another extension goes after the last step it names in `after`,
// or before the first it names in `before`, or at the end; one that
// `replaces` a step takes that step's place. A fixer whose step is not on
// the line is left out, and so is a step that replaces one that is not.

import type { Extension } from "./extension.ts";
import type { FlowStepSpec } from "./flow-step.ts";

export * from "./flow-step.ts";

// A step on the line or beside it, and the extension that adds it.
export type PlacedStep = FlowStepSpec & { by: string };

export type FlowLine = { line: PlacedStep[]; fixers: PlacedStep[] };

function stepsOf(extensions: Extension[]): PlacedStep[] {
  return extensions.flatMap((extension) =>
    extension.flow.map((step) => ({ ...step, by: extension.id })),
  );
}

const placedFreely = (step: PlacedStep) =>
  !step.replaces && step.after.length === 0 && step.before.length === 0;

function placed(line: PlacedStep[], step: PlacedStep): PlacedStep[] {
  const at = (id: string) => line.findIndex((one) => one.id === id);
  if (step.replaces) {
    const replaced = at(step.replaces);
    return replaced < 0 ? line : line.with(replaced, step);
  }
  const after = Math.max(-1, ...step.after.map(at));
  const before = step.before.map(at).filter((index) => index >= 0);
  let index = line.length;
  if (after >= 0) index = after + 1;
  else if (before.length > 0) index = Math.min(...before);
  return [...line.slice(0, index), step, ...line.slice(index)];
}

export function orderFlow(extensions: Extension[]): FlowLine {
  const steps = stepsOf(extensions);
  const onLine = steps.filter((step) => !step.fixes);
  const line = [
    ...onLine.filter(placedFreely),
    ...onLine.filter((step) => !placedFreely(step)),
  ].reduce<PlacedStep[]>(placed, []);
  const ids = new Set(line.map((step) => step.id));
  const fixers = steps.filter(
    (step) => step.fixes !== undefined && ids.has(step.fixes.step),
  );
  return { line, fixers };
}
