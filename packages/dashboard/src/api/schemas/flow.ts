// The build line the Factory › Flow tab draws, as the state carries it: the
// installed extensions' steps in order and the fixers beside them.

import { z } from "zod";

import type { SkillText as ServedSkill } from "../../../../server/src/extensions/factory/skill-text.ts";
import type { FlowView as Served } from "../../../../server/src/flow-view.ts";

const flowStepSchema = z.object({
  id: z.string(),
  name: z.string(),
  about: z.string(),
  phase: z.enum(["prepare", "build", "verify", "test", "hand-over"]),
  who: z.enum(["runner", "agent"]),
  icon: z.enum([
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
  ]),
  by: z.string(),
  skill: z.string().nullable(),
  does: z.array(z.string()),
  limit: z.string().nullable(),
  fail: z
    .object({
      when: z.string(),
      back: z.string().nullable(),
      rounds: z.number().nullable(),
    })
    .nullable(),
  fixes: z
    .object({ step: z.string(), when: z.string(), rounds: z.number() })
    .nullable(),
  replaces: z.string().nullable(),
});

export const flowViewSchema = z.object({
  line: z.array(flowStepSchema),
  fixers: z.array(flowStepSchema),
}) satisfies z.ZodType<Served>;

export type FlowView = z.infer<typeof flowViewSchema>;
export type FlowStep = FlowView["line"][number];
export type FlowPhase = FlowStep["phase"];
export type FlowIcon = FlowStep["icon"];

// What a skill of the line says (GET /api/kobble/factory/skill?name=…).
export const skillTextSchema = z.object({
  name: z.string(),
  from: z.string().nullable(),
  text: z.string(),
}) satisfies z.ZodType<ServedSkill>;
