// The plan card in the conversation (card.ts): the kobold's card tools
// (card-tools.ts), each saving the card and answering with it as the
// kobold reads it, and what a person does to a line of it.

import {
  askOverMinutes,
  type KobbleStore,
  type PlanCard,
} from "@software-factory/core";

import type { PastBuild } from "../../plugs/work.ts";
import type { Act } from "./board-acts.ts";
import {
  cardText,
  EMPTY_CARD,
  type LineAct,
  lineAct,
  lineWords,
  withEstimate,
  writeLines,
} from "./card.ts";
import { withPicture } from "./card-pictures.ts";
import type { CardTools } from "./card-tools.ts";
import { pastBuildsText } from "./estimate.ts";

// What the card tools read besides the store: the last cards the builder
// built (the Factory's plug), to estimate by.
export type CardSources = { pastBuilds?: () => Promise<PastBuild[]> };

export function cardTools(
  on: CardSources & {
    id: string;
    root?: string;
    store: () => KobbleStore;
    onChange: () => void;
    act: (act: Act) => string;
  },
): CardTools {
  const { id } = on;
  const card = () => on.store().card(id) ?? EMPTY_CARD;
  const saved = (next: PlanCard) => {
    on.store().saveCard(id, next);
    on.onChange();
    return cardText(next);
  };
  return {
    writeCard: (area, lines, remove) =>
      saved(writeLines(card(), area, lines, remove)),
    pictureCard: (area, title, diagram) =>
      saved(withPicture(card(), area, title, diagram)),
    estimateCard: (estimate, parts) =>
      saved(withEstimate(card(), estimate, parts)),
    pastBuilds: async () => {
      const past = await (on.pastBuilds?.() ?? Promise.resolve([]));
      const limit = askOverMinutes(on.root ?? "");
      return [
        pastBuildsText(past),
        limit > 0
          ? `The team's limit for one card: ${String(limit)} minutes.`
          : "The team set no limit for one card.",
      ].join("\n");
    },
    answer: (thing, answer) => on.act({ act: "answer", id: thing, ...answer }),
  };
}

// A person agreed to lines or questioned one: the card saved, and what
// they did in words the kobold hears.
export function cardActDone(
  store: KobbleStore,
  id: string,
  act: LineAct,
): string {
  const card = store.card(id) ?? EMPTY_CARD;
  store.saveCard(id, lineAct(card, act));
  return lineWords(card, act);
}
