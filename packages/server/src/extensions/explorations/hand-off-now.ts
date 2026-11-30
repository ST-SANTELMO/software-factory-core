// A hand-off as the button and the kobold run it: the spec written (each
// step shown on the page), compared with the builder's last built cards,
// then the card made and the prototypes stopped. Over the team's limit it
// is kept for later instead: its prototypes stay, so it can be explored
// again.

import { askOverMinutes } from "@software-factory/core";

import { handOff } from "./actions.ts";
import type { HandOffs } from "./handing-off.ts";
import type { HandedOff } from "./later.ts";
import type { ExplorationPrototypes } from "./prototypes.ts";
import type { ExplorationsOptions } from "./routes.ts";
import { specWriter } from "./spec-writer.ts";
import { unmadeOf } from "./unmade.ts";

export function handOffRunner(
  handOffs: HandOffs,
  prototypes: ExplorationPrototypes,
  options: ExplorationsOptions,
): (id: string, asked?: { split?: boolean }) => Promise<HandedOff> {
  return (id, asked = {}) =>
    handOffs.run(id, async ({ stage, step }) => {
      const write = specWriter({
        claude: options.claude,
        project: options.project,
        root: options.root,
        store: options.store,
        onActivity: step,
      });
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
