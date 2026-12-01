// The plan an exploration works out: its parts (product, UI/UX, tech,
// testing), how a choice on its board is answered, and the plan card the
// kobold writes while the team talks (card.json beside the board).

import { z } from "zod";

const text = z.string().trim().min(1);

// How long the builder will likely need for a card, in minutes (from the
// shortest to the longest it may take), and the past cards it was compared
// with.
export const estimateSchema = z.strictObject({
  low: z.number().int().positive(),
  high: z.number().int().positive(),
  like: z.array(z.number().int().positive()),
});

// A part of a hand-off too big for one card: its title, what it builds,
// and how long the builder will likely need for it.
export const handOffPartSchema = z.strictObject({
  title: text,
  spec: z.string().min(1),
  estimate: estimateSchema,
});

// The parts of a plan: what it is for and what changes for whom (product),
// what people see and do (UI/UX), how it works behind the screens (tech),
// and how it is checked (testing). The team weighs in on the first three;
// testing the kobold writes itself.
export const PLAN_AREAS = ["product", "uiux", "tech", "testing"] as const;
export const ASKED_AREAS = ["product", "uiux", "tech"] as const;

// How a choice is answered: one option (the default), several of them
// (ticked), each option sorted into now, later or not (scope), the
// options put in order (order), or a number on a scale (amount).
export const CHOICE_MODES = [
  "one",
  "several",
  "scope",
  "order",
  "amount",
] as const;
export const SCOPES = ["now", "later", "not"] as const;

// A page a choice's facts came from (a price, a rule, how others do it),
// and the day it was read: prices change.
const sourceSchema = z.strictObject({
  url: z.url({ protocol: /^https?$/ }),
  title: text,
  checked: z.iso.date(),
});

// A choice answered with a number: its scale, its unit, the value picked
// (none yet) and what a few values mean ("≈ €40 a month").
const amountSchema = z
  .strictObject({
    min: z.number(),
    max: z.number(),
    step: z.number().positive(),
    unit: z.string().max(20),
    value: z.number().nullable(),
    marks: z
      .array(z.strictObject({ at: z.number(), says: text }))
      .max(6)
      .optional(),
  })
  .refine((one) => one.max > one.min, "max is above min");

// An option of a choice: one capital letter.
export const optionKey = z
  .string()
  .regex(/^[A-Z]$/, "an option is one capital letter");

// What a choice holds for the plan: the part of the plan it decides, how
// it is answered (one option when not said) and the answers (the options
// ticked, each option's scope, the options in order, or a number), and
// where its facts came from.
export const choicePlanFields = {
  area: z.enum(ASKED_AREAS).optional(),
  mode: z.enum(CHOICE_MODES).optional(),
  picked: z.array(optionKey).optional(),
  scope: z.record(optionKey, z.enum(SCOPES)).optional(),
  order: z.array(optionKey).optional(),
  amount: amountSchema.optional(),
  sources: z.array(sourceSchema).max(6).optional(),
};

// The plan card of an exploration (card.json beside its board): what the
// builder gets at hand-off, written by the kobold while the team talks, a
// part of the plan at a time. Each line is agreed (the team decided it) or
// proposed by the kobold (with why); `from` is only on older cards, which
// said where a line was decided. A person may question a
// line: it is open again until the kobold takes it up. The estimate and,
// over the team's limit, the parts it could be built in, go with it.
const lineSchema = z.strictObject({
  id: z.string().regex(/^l-\d+$/, "a line's id is l- and a number"),
  text,
  agreed: z.boolean(),
  from: z.string().optional(),
  why: z.string().optional(),
  questioned: z.boolean().optional(),
});

// A picture on the plan card: a Mermaid diagram (a flow, a sequence, the
// data, the states) that explains a part of the plan, with its title. It is
// drawn in the spec view and goes into the issue as it is: GitHub draws
// Mermaid too.
export const MOST_PICTURES_PER_AREA = 3;
const pictureSchema = z.strictObject({
  area: z.enum(ASKED_AREAS),
  title: text.max(80),
  diagram: text.max(4000),
});

export const planCardSchema = z.strictObject({
  product: z.array(lineSchema),
  uiux: z.array(lineSchema),
  tech: z.array(lineSchema),
  testing: z.array(lineSchema),
  pictures: z.array(pictureSchema).max(9).optional(),
  estimate: estimateSchema.optional(),
  parts: z.array(handOffPartSchema).max(5).optional(),
});

export type Estimate = z.infer<typeof estimateSchema>;
export type PlanCard = z.infer<typeof planCardSchema>;
export type PlanLine = z.infer<typeof lineSchema>;
export type PlanPicture = z.infer<typeof pictureSchema>;
export type PlanArea = (typeof PLAN_AREAS)[number];
