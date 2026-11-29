// Explorations: an idea thought through with Doodle, the explorer kobold,
// on a whiteboard; Tinker, its maker, builds prototypes of it, and the one
// the team agrees on is handed off as a card (the `tasks` slot). It owns
// the `explorations` records and offers them through its plug (`ideas`);
// who an idea is for comes from Personas' plug, a prototype's tests from
// Testing's (`tests`),
// the board's ideas and the builder's past build times (a hand-off's
// estimate) from the Factory's (`work`).

import { defineExtension } from "@software-factory/core";

import { keptAll, usageOf } from "../../kobble/records.ts";
import type { Host, Served } from "../../plugs/extension.ts";
import { explorationAnswers } from "./answers.ts";
import { ideasOffer } from "./ideas.ts";
import { servedExplorations } from "./routes.ts";
import { explorationsPlug } from "./support.ts";
import { explorationRoutes } from "./usage.ts";

export const extension = defineExtension({
  id: "explorations",
  name: "Explorations",
  about: "Explore an idea before building.",
  core: true,
  needs: ["factory"],
  // An agreed prototype is handed off as a card on the board.
  slots: ["tasks"],
  brings: {
    pages: ["explore"],
    blocks: ["exploring"],
    kobolds: ["explorer"],
  },
  stages: [
    {
      id: "explore",
      name: "Explorations",
      after: ["signals"],
      before: ["build", "done"],
    },
  ],
});

export function serve(host: Host): Served {
  const personas = () => host.plug("personas");
  const explorations = servedExplorations({
    project: host.project,
    root: host.factory,
    claude: host.claude,
    browser: host.browser,
    store: host.store,
    cards: host.cards,
    ideas: () => host.plug("work")?.ideas() ?? [],
    pastBuilds: async () => (await host.plug("work")?.pastBuilds()) ?? [],
    personas,
    testing: () => host.plug("tests"),
    onChange: () => {
      host.changed("explorations");
    },
  });
  return {
    routes: keptAll(
      explorationRoutes(explorations, () =>
        usageOf(host.factory, host.project),
      ),
    ),
    answers: explorationAnswers({
      boardTools: (id) => explorations.talks.tools(id),
      makerTools: (id, key) => explorations.prototypes.makerTools(id, key),
      worlds: explorations.worlds,
    }),
    offers: {
      ideas: ideasOffer({
        store: host.store,
        personas,
        prototype: (id, key, persona) =>
          explorations.prototypes.address(id, key, persona),
      }),
      home: { blocks: () => homeBlocks(host) },
    },
    support: () =>
      explorationsPlug({
        store: host.store,
        personas,
        talks: explorations.talks,
        changed: host.changed,
      }),
    // Where the server answers Doodle's board tools and the makers'.
    listen: (base) => {
      explorations.talks.serveToolsAt(`${base}/kobble/explorations/mcp`);
      explorations.prototypes.serveAt(base);
    },
    stop: () => {
      explorations.close();
    },
  };
}

// The data of the Explorations Home block: how many are being explored.
function homeBlocks(host: Host): Record<string, unknown> {
  const all = host.records()?.all("explorations") ?? [];
  return {
    exploring: {
      count: all.filter((one) => one.status === "exploring").length,
    },
  };
}
