// What the kobold writes for a choice in its tools (board-tools.ts): an
// option, the trade-offs the options are compared on, and the extras: the
// part of the plan it decides, how it is answered, its scale and sources.

import { ASKED_AREAS, CHOICE_MODES } from "@software-factory/core";
import { z } from "zod";

import type { ChoiceExtras } from "./choice-modes.ts";

export const option = z.object({
  key: z
    .string()
    .optional()
    .describe("An option to change (A, B…); none: a new one."),
  name: z.string().optional().describe("A few words."),
  difference: z.string().optional().describe("How it differs, in one line."),
});

// A choice's trade-offs: the points its options are compared on, each with
// a short cell per option.
export const points = z
  .array(
    z.object({
      label: z
        .string()
        .describe(
          "What is compared, a word or two: Cost, Work, Where data lives.",
        ),
      cells: z
        .record(z.string(), z.string())
        .describe(
          'Each option\'s answer by its letter, a few words: {A: "Free", B: "€5 a month"}.',
        ),
    }),
  )
  .max(6);

export const extras = {
  area: z
    .enum(ASKED_AREAS)
    .optional()
    .describe("The part of the plan it decides: product, uiux or tech."),
  mode: z
    .enum(CHOICE_MODES)
    .optional()
    .describe(
      "How the team answers: one option (default), several (tick), scope (now/later/not each), order (rank them), amount (a number).",
    ),
  amount: z
    .object({
      min: z.number(),
      max: z.number(),
      step: z.number().positive(),
      unit: z.string().describe("hours, € a month, people …"),
      marks: z
        .array(
          z.object({
            at: z.number(),
            says: z.string().min(1).describe("What this value means."),
          }),
        )
        .max(6)
        .optional(),
    })
    .optional()
    .describe("For mode amount: the scale and what a few values mean."),
  sources: z
    .array(
      z.object({
        url: z.string(),
        title: z.string().describe("The page, a few words."),
      }),
    )
    .max(6)
    .optional()
    .describe("The pages its facts came from (prices, rules, examples)."),
};

// The extras the kobold gave, as a choice act takes them.
export function extrasOf(a: Record<string, unknown>): ChoiceExtras {
  const given: Record<string, unknown> = {};
  for (const key of ["area", "mode", "amount", "sources"])
    if (a[key] !== undefined) given[key] = a[key];
  return given;
}
