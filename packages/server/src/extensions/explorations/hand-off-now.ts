// A hand-off as the button and the kobold run it: the spec taken from the
// plan card (or, without one, written, each step shown on the page),
// compared with the builder's last built cards, then the card made and the
// prototypes stopped. Over the team's limit it is kept for later instead:
// its prototypes stay, so it can be explored again.

import { askOverMinutes, type KobbleStore } from "@software-factory/core";

import { handOff } from "./actions.ts";
import type { HandOffs } from "./handing-off.ts";
import type { HandedOff } from "./later.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationsOptions } from "./routes.ts";
import { cardSpec, hasCard } from "./card.ts";
import { type SpecWriter, specWriter } from "./spec-writer.ts";
import { unmadeOf } from "./unmade.ts";

// The plan card the kobold wrote while the team talked is the spec; an
// exploration without one (from before the card) gets it written.
export function cardWriter(
  store: KobbleStore,
  id: string,
  fallback: SpecWriter,
): SpecWriter {
  return async (input) => {
    const card = store.card(id);
    return hasCard(card) ? cardSpec(card, store.board(id)) : fallback(input);
  };
}

export function handOffRunner(
  handOffs: HandOffs,
  prototypes: ExplorationPrototypes,
  options: ExplorationsOptions,
): (id: string, asked?: { split?: boolean }) => Promise<HandedOff> {
  return (id, asked = {}) =>
    handOffs.run(id, async ({ stage, step }) => {
      const write = cardWriter(
        options.store(),
        id,
        specWriter({
          claude: options.claude,
          project: options.project,
          root: options.root,
          store: options.store,
          onActivity: step,
        }),
      );
      const handed = await handOff(options.store(), id, options.cards, write, {
        // Only when a card is to be made: kept for later, none is.
        onCard: () => {
          stage("card");
        },
        testing: options.testing(),
        unmade: unmadeOf(options.project),
        ...(options.pastBuilds ? { past: options.pastBuilds } : {}),
        limit: askOverMinutes(options.root),
        split: asked.split === true,
      });
      if (!handed.later) {
        stage("prototypes");
        await prototypes.removeAll(id);
      }
      return handed;
    });
}
