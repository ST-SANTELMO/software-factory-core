// The parts a hand-off too big for one card comes in (split.ts): the
// spec writer writes them after the spec and its estimate, under a line
// "SPLIT" (guide handoff-spec.md), each "### Part <n>: <title>", what it
// builds, and its own estimate line; and the text of a part's card.

import type { Exploration } from "@software-factory/core";

import { splitEstimate } from "./estimate.ts";

// A part: its title, what it builds, and its estimate.
export type HandOffPart = NonNullable<
  NonNullable<Exploration["later"]>["parts"]
>[number];

const SPLIT = /^SPLIT\s*$/m;
const PART = /^### Part \d+: (.+)$/m;

// The text before SPLIT, and the parts after it; none when there are fewer
// than two that each carry an estimate (then it is not split).
export function partsOf(text: string): { text: string; parts: HandOffPart[] } {
  const at = SPLIT.exec(text);
  if (!at) return { text, parts: [] };
  const before = text.slice(0, at.index).trim();
  const parts = text
    .slice(at.index + at[0].length)
    .split(/^(?=### Part \d)/m)
    .flatMap((piece) => {
      const title = PART.exec(piece)?.[1]?.trim();
      if (!title) return [];
      const { spec, estimate } = splitEstimate(piece.replace(PART, "").trim());
      return estimate && spec ? [{ title, spec, estimate }] : [];
    });
  return { text: before, parts: parts.length >= 2 ? parts : [] };
}

// A part's card: which part of how many it is, what it builds, and the
// whole plan below for the builder to see where it fits.
export function partText(
  part: HandOffPart,
  index: number,
  all: HandOffPart[],
  whole: string,
): string {
  const others = all
    .map(
      (one, at) =>
        `${String(at + 1)}. ${one.title}${at === index ? " (this card)" : ""}`,
    )
    .join("\n");
  return [
    `**Part ${String(index + 1)} of ${String(all.length)}.** Build only this part; the others are their own cards, built after it.`,
    "",
    part.spec,
    "",
    "### The parts",
    others,
    "",
    "<details><summary>The whole plan</summary>",
    "",
    whole,
    "",
    "</details>",
  ].join("\n");
}
