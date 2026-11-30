// Updates in the factory: the owner's folder follows GitHub's main (see
// project-updates.ts), looked at every few minutes once a factory is open.
// After an update, by a press or by itself: what the changes need is
// installed when their package files changed; when that brings a new
// Kobble, the factory itself starts again on it (with the products that
// ran); otherwise the products that run start again. Beside it, whether a
// newer Kobble is out (kobble-release.ts), and preparing it as a card. The
// sidebar shows it when something needs the owner; Settings › Updates has
// the switch.

import {
  chooseUpdatesByItself,
  FACTORY_FOLDER,
  hasFactory,
  updatesByItself,
} from "@software-factory/core";
import { join } from "node:path";

import type { Route } from "../http.ts";
import { on } from "../asked.ts";
import {
  KobbleReleases,
  type ReleaseCard,
  type ReleaseView,
  upgradeBody,
} from "./kobble-release.ts";
import { KobbleNotes, type KobbleNotesOptions } from "./kobble-notes.ts";
import {
  type AfterUpdate,
  type Git,
  ProjectUpdates,
  type UpdatesState,
} from "./project-updates.ts";

export type UpdatesView = UpdatesState & { release: ReleaseView };

export type UpdatesOptions = {
  project: string;
  // The products that run now, to start again after an update.
  restartRunning: () => Promise<void>;
  // npm install in the project.
  install: () => Promise<void>;
  // True when the project's package.json pins another Kobble than the one
  // this factory runs.
  newKobble: () => boolean;
  // The factory starting again on the Kobble now installed; none where the
  // factory cannot.
  restartFactory?: () => Promise<void>;
  releases: KobbleNotesOptions & {
    tags: () => Promise<string[] | null>;
    cards: () => ReleaseCard[];
    // Puts a card in To do on the connected board, told its number as soon
    // as the issue is made.
    create: (
      title: string,
      body: string,
      made: (issue: { number: number; url: string }) => void,
    ) => Promise<unknown>;
    // Moves a card to To do.
    build?: (number: number) => Promise<unknown>;
    // Reads the board again.
    refresh?: () => void;
  };
  onChange: () => void;
  git?: Git;
  everyMs?: number;
};

// The files whose change means npm install.
const PACKAGE_FILES = /(^|\/)package(-lock)?\.json$/;

export function afterUpdate(
  options: Pick<
    UpdatesOptions,
    "install" | "newKobble" | "restartFactory" | "restartRunning"
  >,
): AfterUpdate {
  return async (changed, say) => {
    if (changed.some((file) => PACKAGE_FILES.test(file))) {
      say("Installing what the changes need");
      await options.install();
      if (options.newKobble() && options.restartFactory) {
        say("Starting the factory again on the new Kobble");
        await options.restartFactory();
        return;
      }
    }
    say("Starting the products again");
    await options.restartRunning();
  };
}

// The folder following GitHub's main, with the switch kept in the factory.
function projectUpdates(options: UpdatesOptions, factory: string) {
  return new ProjectUpdates({
    root: options.project,
    choice: {
      read: () => hasFactory(factory) && updatesByItself(factory),
      write: (yes: boolean) => {
        chooseUpdatesByItself(factory, yes);
      },
    },
    after: afterUpdate(options),
    ...(options.git ? { git: options.git } : {}),
  });
}

export function servedUpdates(options: UpdatesOptions) {
  const factory = join(options.project, FACTORY_FOLDER);
  const updates = projectUpdates(options, factory);
  const releases = new KobbleReleases({
    ...options.releases,
    onChange: options.onChange,
  });
  updates.subscribe(() => {
    options.onChange();
  });
  const notes = new KobbleNotes(options.releases);
  const view = (): UpdatesView => ({
    ...updates.state,
    release: releases.view(),
  });
  let stops: (() => void)[] = [];
  const routes: Record<string, Route> = {
    "GET /api/updates": view,
    // What each Kobble release changed, in the page's language.
    "GET /api/updates/whats-new": (_body, url) =>
      notes.view(url.searchParams.get("language") ?? "en", releases.status()),
    "POST /api/updates/look": async () => {
      await Promise.all([updates.look(), releases.look()]);
    },
    "POST /api/updates/update": () => updates.update(),
    "POST /api/updates/by-itself": (body) => {
      updates.chooseByItself(on(body));
    },
    // The upgrade to the newest Kobble, as a card in To do for the builder:
    // made, or the one waiting in Backlog moved. It answers at once; the
    // view follows the card (kobble-release.ts).
    "POST /api/updates/prepare-release": () => {
      releases.prepare((newest) =>
        upgradeBody(options.releases.current, newest),
      );
      return view();
    },
  };
  return {
    routes,
    start: () => {
      if (!hasFactory(factory)) return;
      void updates.look();
      stops = [updates.follow(options.everyMs), releases.follow()];
    },
    close: () => {
      for (const stop of stops) stop();
      stops = [];
    },
  };
}
