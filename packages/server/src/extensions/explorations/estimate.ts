// A hand-off's estimate: how long the builder will likely be at work on the
// card. The spec writer ends the spec with a line "ESTIMATE: 40-70 minutes;
// like #63, #66" (guide handoff-spec.md), comparing the idea with the last
// cards the builder built (the Factory's `work` plug). The line is taken
// off the spec and written on the card in words; over the team's limit
// (Settings › AI models, Builder) the idea is kept for later instead.

import type { Estimate } from "@software-factory/core";

import type { PastBuild } from "../../plugs/work.ts";

// The spec without its estimate line, and the estimate; none when the line
// is missing or makes no sense (then the hand-off goes on as before).
export function splitEstimate(text: string): {
  spec: string;
  estimate: Estimate | null;
} {
  const lines = text.split("\n");
  const at = lines.findIndex((line) => line.trim().startsWith("ESTIMATE:"));
  if (at === -1) return { spec: text, estimate: null };
  const line = lines[at] ?? "";
  const spec = lines
    .filter((_, index) => index !== at)
    .join("\n")
    .trim();
  const [low = 0, high = 0] = (line.split(";")[0]?.match(/\d+/g) ?? []).map(
    Number,
  );
  if (!(low > 0 && high >= low)) return { spec, estimate: null };
  const after = line.split(/;\s*like/i)[1] ?? "";
  const like = [...after.matchAll(/#(\d+)/g)]
    .map((one) => Number(one[1]))
    .slice(0, 3);
  return { spec, estimate: { low, high, like } };
}

// Kept for later: the builder would likely need longer than the limit (0
// never keeps one).
export function overLimit(estimate: Estimate | null, limit: number): boolean {
  return estimate !== null && limit > 0 && estimate.high > limit;
}

// The estimate in words, as the card shows it.
export function estimateLine(estimate: Estimate): string {
  const cards = estimate.like.map((one) => "#" + String(one)).join(", ");
  const like = cards ? ` (like ${cards})` : "";
  return `**Estimate:** about ${spanOf(estimate)} of building${like}.`;
}

// "40–70 minutes", "1–2 hours", "45 minutes to 2 hours".
export function spanOf({ low, high }: Estimate): string {
  if (high < 90) return `${String(low)}–${String(high)} minutes`;
  const hours = (minutes: number) => Math.round((minutes / 60) * 2) / 2;
  if (low < 60) return `${String(low)} minutes to ${String(hours(high))} hours`;
  return hours(low) === hours(high)
    ? `about ${String(hours(high))} hours`
    : `${String(hours(low))}–${String(hours(high))} hours`;
}

// The past cards, as the spec writer reads them.
export function pastBuildsText(past: PastBuild[]): string {
  if (past.length === 0) return "(None yet: estimate from the size alone.)";
  return past
    .map(
      (one) =>
        `- #${String(one.number)} “${one.title}”: ${String(one.minutes)} minutes`,
    )
    .join("\n");
}
