// Kept for later: a hand-off whose estimate (estimate.ts) is over the
// team's limit makes no card yet. The exploration keeps its spec, its
// estimate and what was agreed on the board then, until the team says
// Build now (it is handed off again, from that spec) or Keep exploring
// (it is explored again, and the spec written anew at the next hand-off).

import {
  type Estimate,
  type Exploration,
  type KobbleStore,
  reproText,
} from "@software-factory/core";

import type { PastBuild } from "../../plugs/work.ts";
import { Refused } from "../../refused.ts";
import { estimateLine, overLimit, spanOf, splitEstimate } from "./estimate.ts";
import type { SpecInput, SpecWriter } from "./spec-writer.ts";
import { type HandOffPart, partsOf } from "./parts.ts";

// Handed off as a card (or, split, as several: the first is `issue`), or
// kept for later (over the limit), with the parts it could be split into.
export type HandedOff =
  | {
      later: false;
      issue: number;
      url: string;
      estimate: Estimate | null;
      parts?: { number: number; url: string }[];
    }
  | { later: true; estimate: Estimate; parts: number };

export type Written = {
  spec: string;
  estimate: Estimate | null;
  parts?: HandOffPart[];
};

export function withoutLater(exploration: Exploration): Exploration {
  const rest = { ...exploration };
  delete rest.later;
  return rest;
}

// Keep exploring: explored again (to make it smaller, say).
export function exploreAgain(store: KobbleStore, id: string): Exploration {
  const exploration = store.get("explorations", id);
  if (exploration?.status !== "later")
    throw new Refused(`${id} is not kept for later.`);
  return store.put("explorations", {
    ...withoutLater(exploration),
    status: "exploring",
  });
}

// The spec, written now with the last built cards to compare with, and its
// estimate taken off it; the short summary when it cannot be written.
export async function writeEstimated(
  write: SpecWriter | undefined,
  input: Omit<SpecInput, "past">,
  past: (() => Promise<PastBuild[]>) | undefined,
): Promise<Written> {
  const builds = past ? await past().catch(() => [] as PastBuild[]) : [];
  const text = await write?.({ ...input, past: builds });
  if (!text) return { spec: input.summary, estimate: null };
  const { text: whole, parts } = partsOf(text);
  return { ...splitEstimate(whole), ...(parts.length > 0 ? { parts } : {}) };
}

// Kept for later when over the limit, unless it was already (handed off
// again then means Build now); null when the card is to be made.
export function keepForLater(
  store: KobbleStore,
  exploration: Exploration,
  written: Written,
  agreed: string,
  more: { limit?: number; now?: Date },
): HandedOff | null {
  const { spec, estimate, parts = [] } = written;
  if (exploration.status === "later" || estimate === null) return null;
  if (!overLimit(estimate, more.limit ?? 0)) return null;
  store.put("explorations", {
    ...exploration,
    status: "later",
    later: {
      spec,
      estimate,
      agreed,
      since: (more.now ?? new Date()).toISOString(),
      ...(parts.length > 0 ? { parts } : {}),
    },
  });
  return { later: true, estimate, parts: parts.length };
}

// The card's text: the spec, its estimate in words, how to reproduce each
// bug it heard from a test, and the hidden mark.
export function cardText(
  written: Written,
  exploration: Exploration,
  prototype: string | undefined,
): string {
  const told = written.estimate ? `\n\n${estimateLine(written.estimate)}` : "";
  const repros = exploration.heard.flatMap((one) =>
    one.repro ? [`\n\n${reproText(one.repro)}`] : [],
  );
  const mark = `<!-- factory:kobble exploration=${exploration.id} prototype=${prototype ?? "none"} -->`;
  return `${written.spec}${told}${repros.join("")}\n\n${mark}`;
}

// What Doodle hears after handing off on the team's yes.
export function handOffAnswer(handed: HandedOff, limit: number): string {
  if (handed.later) {
    const split =
      handed.parts > 0
        ? ` It can also be split into ${String(handed.parts)} smaller cards, each waiting for the one before (hand off again with split; the Split it button).`
        : "";
    return `Kept for later: the builder would likely need ${spanOf(handed.estimate)}, longer than the ${String(limit)} minutes the team set in Settings › AI models, Builder. No card is made yet.${split} Tell the team, and ask: ${handed.parts > 0 ? "split it, " : ""}build it now anyway as one card (hand it off again), or keep exploring to make it smaller (the Keep exploring button on the page)? It waits in Explorations › Later until they decide.`;
  }
  if (handed.parts) {
    const cards = handed.parts.map((one) => "#" + String(one.number));
    return `Handed off split into ${String(cards.length)} cards, in To do, each waiting for the one before: ${cards.join(", ")}. The builder builds them one after another. The exploration is closed.`;
  }
  const time = handed.estimate
    ? ` The builder will likely need ${spanOf(handed.estimate)}.`
    : "";
  return `Handed off as #${String(handed.issue)} (${handed.url}), in To do: the builder takes it from there.${time} The exploration is closed.`;
}
