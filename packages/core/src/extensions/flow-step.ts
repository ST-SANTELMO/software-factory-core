// A step of the build line: what the builder does to a card between To do
// and Review. The runner walks the steps in order. A runner step is the
// factory's own code (take the card, sync with main, run the checks, open
// the pull request); an agent step is Claude Code following one skill. Each
// step passes or fails, and says what a failure does: a fixer step runs
// (resolve the conflict, fix the checks) and the step is tried again, the
// line goes back to an earlier step a few times, or the builder stops and
// asks on the card. Extensions add steps the way they add stages, by naming
// their neighbours, and may take the place of a step (Testing's persona test
// takes the place of the demo).

import { z } from "zod";

const id = z.string().regex(/^[a-z][a-z0-9-]*$/);

// The phases the line is shown in, left to right.
export const FLOW_PHASES = [
  "prepare",
  "build",
  "verify",
  "test",
  "hand-over",
] as const;
export type FlowPhase = (typeof FLOW_PHASES)[number];

// The icons a step can be drawn with (the dashboard has one for each).
export const FLOW_ICONS = [
  "inbox",
  "merge",
  "conflict",
  "code",
  "sparkles",
  "checks",
  "wrench",
  "eye",
  "person",
  "book",
  "pull-request",
] as const;

// What a failed step does: back to an earlier step, up to `rounds` times,
// then it asks; or it asks at once. A step with a fixer fails into its fixer.
const failSchema = z.union([
  z.object({
    when: z.string().min(1),
    back: id,
    rounds: z.number().int().min(1),
  }),
  z.object({ when: z.string().min(1), ask: z.literal(true) }),
]);

export const flowStepSchema = z.object({
  id,
  name: z.string().min(1),
  about: z.string().min(1),
  phase: z.enum(FLOW_PHASES),
  who: z.enum(["runner", "agent"]),
  icon: z.enum(FLOW_ICONS),
  // The skill an agent step follows.
  skill: id.optional(),
  // What the runner does, for a runner step, one line each.
  does: z.array(z.string().min(1)).default([]),
  // How long an agent step may take ("Up to 3 sessions").
  limit: z.string().min(1).optional(),
  fail: failSchema.optional(),
  // A fixer: runs only when the step named fails (`when` says how), and
  // then that step is tried again, up to `rounds` times. It sits beside the
  // line, not on it.
  fixes: z
    .object({
      step: id,
      when: z.string().min(1),
      rounds: z.number().int().min(1).default(1),
    })
    .optional(),
  // The step it takes the place of, when its extension is installed.
  replaces: id.optional(),
  after: z.array(id).default([]),
  before: z.array(id).default([]),
});

export type FlowStepSpec = z.infer<typeof flowStepSchema>;
export type FlowFail = z.infer<typeof failSchema>;
export type FlowStepFile = z.input<typeof flowStepSchema>;
