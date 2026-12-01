// The kobold's board tools that sort out what is there rather than add to
// it: mark the option the team picked, the prototype the team will build,
// and put things under a topic (served with the others, board-tools.ts).

import { z } from "zod";

import type { Act } from "./board-acts.ts";

export type BoardTool = {
  name: string;
  description: string;
  input: z.ZodRawShape;
  act: (args: Record<string, unknown>) => Act;
};

export const ARRANGE_TOOLS: BoardTool[] = [
  {
    name: "choose_option",
    description:
      "Mark the option the team picked on a choice (its letter), or none to take it back. Use it when they decide; never write the decision into the choice's title.",
    input: { id: z.string(), option: z.string().nullable() },
    act: (a) => ({
      act: "choose",
      id: String(a.id),
      option: typeof a.option === "string" ? a.option.toUpperCase() : null,
    }),
  },
  {
    name: "agree",
    description:
      "Mark the prototype the team will build (agreed: true), or take that back. Only a prototype is agreed, one at most, with one variant: name it (its letter), or the variant shown on the board is the one agreed.",
    input: {
      id: z.string(),
      agreed: z.boolean(),
      variant: z.string().optional(),
    },
    act: (a) => ({
      act: "agree",
      id: String(a.id),
      agreed: a.agreed === true,
      ...(typeof a.variant === "string" && a.variant
        ? { variant: a.variant.toUpperCase() }
        : {}),
    }),
  },
  {
    name: "group_things",
    description:
      "Put things under one topic (a few words you choose, like “Sending the reminder”): the board draws them together in a named area. Group as topics appear, so the board stays tidy; renaming a group is grouping its things again with the new words. An empty title takes them out of their group.",
    input: { title: z.string().max(40), ids: z.array(z.string()).min(1) },
    act: (a) => ({
      act: "group",
      title: String(a.title),
      ids: (a.ids as unknown[]).map(String),
    }),
  },
];
