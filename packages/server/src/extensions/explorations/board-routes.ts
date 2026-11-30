// What a person does on an exploration's board, as buttons: the acts of
// person-acts.ts (on the board and on its plan card), a picture, any other
// file (board-files.ts), and the things they add themselves (own-things.ts). Each is done, then the page is told.

import type { KobbleStore } from "@software-factory/core";

import { field } from "../../asked.ts";
import type { Route } from "../../http.ts";
import { type Look, lookAtPage } from "./link-preview.ts";
import { addFile } from "./board-files.ts";
import { ownThings } from "./own-things.ts";
import { addPicture, lineActOf, personActs } from "./person-acts.ts";
import { explorationOf } from "./actions.ts";
import { cardActDone } from "./talk-card.ts";
import type { ExplorationTalks } from "./talks.ts";

export function boardRoutes(
  store: () => KobbleStore,
  button: (act: (body: unknown) => unknown) => Route,
  talks: ExplorationTalks,
  options: {
    // How a link's page is read for its preview (the web unless a test says).
    look?: Look;
    onChange: () => void;
  },
): Record<string, Route> {
  const id = (body: unknown) => explorationOf(store(), field(body, "id")).id;
  return {
    "POST /api/kobble/explorations/board": button((body) => {
      personActs(store(), talks, id(body), body);
    }),
    // A person agrees to lines of the plan card or questions one (the
    // kobold hears it with their next words), or says how one should
    // change (said in the conversation at once).
    "POST /api/kobble/explorations/card": button((body) => {
      const on = id(body);
      const act = lineActOf(body);
      const words = cardActDone(store(), on, act);
      if (act.act === "change") void talks.say(on, words);
      else talks.personDid(on, words);
    }),
    "POST /api/kobble/explorations/picture": button((body) => ({
      thing: addPicture(store(), talks, id(body), body),
    })),
    "POST /api/kobble/explorations/file": button((body) => ({
      thing: addFile(store(), talks, id(body), body),
    })),
    // A note, a link, a stroke on a card: what a person adds themselves.
    "POST /api/kobble/explorations/mine": button((body) =>
      ownThings(
        {
          store: store(),
          talks,
          look: options.look ?? lookAtPage,
          onChange: options.onChange,
        },
        id(body),
        body,
      ),
    ),
  };
}
