// Updates for the session's project: after an update, the products that
// run start again, so the new version is what the owner sees; a new Kobble
// in package.json is installed and the factory starts again on it.

import {
  CORE_VERSION,
  FACTORY_FOLDER,
  RELEASE_SOURCE,
  releaseOf,
  run,
} from "@software-factory/core";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import type { Cards } from "../cards/cards.ts";
import { codeHostFor, type CodeHosts } from "../code-host.ts";
import { CORE_PACKAGE } from "../pin-core.ts";
import type { Session } from "../session.ts";
import { hostNotes, offlineNotes } from "./kobble-notes.ts";
import { servedUpdates } from "./served.ts";

export function updatesOf(
  session: Session,
  onChange: () => void,
  cards: () => Cards,
  // The code hosts, by the extension that fills the `code` slot: Kobble's
  // own releases are read through the one in use.
  hosts: CodeHosts,
  restartFactory?: (resume: string[]) => Promise<void>,
) {
  const { project } = session.options;
  return servedUpdates({
    project,
    onChange,
    restartRunning: async () => {
      const launcher = launcherOf(session);
      if (!launcher) return;
      for (const part of launcher.state())
        if (part.area === "products" && part.light === "running")
          await launcher.restart(part.id);
    },
    install: async () => {
      await run("npm", ["install", "--no-audit", "--no-fund"], {
        cwd: project,
      });
    },
    newKobble: () => {
      const pinned = pinnedKobble(project);
      return pinned !== null && pinned !== releaseOf(CORE_VERSION);
    },
    ...(restartFactory
      ? {
          restartFactory: () =>
            restartFactory(
              (launcherOf(session)?.state() ?? [])
                .filter((part) => part.light === "running")
                .map((part) => part.id),
            ),
        }
      : {}),
    releases: {
      current: CORE_VERSION,
      tags: async () => {
        try {
          const out = await run(
            "git",
            ["ls-remote", "--tags", repositoryUrl(), "release-*"],
            { env: { GIT_TERMINAL_PROMPT: "0" } },
          );
          return out.split("\n");
        } catch {
          return null;
        }
      },
      offline: () => offlineNotes(import.meta.dirname),
      online: () => hostNotes(kobbleReleases(session, hosts)),
      cards: () => session.plugged.plug("work")?.view()?.cards ?? [],
      create: (title, body, made) => cards().create(title, body, "todo", made),
      build: (number) => cards().move(number, "todo"),
      refresh: () => session.plugged.plug("work")?.refresh(),
    },
  });
}

function launcherOf(session: Session) {
  try {
    return session.launcherOrRefuse();
  } catch {
    return null;
  }
}

// The Kobble the project's package.json pins (github:…#release-0.12.0), or
// null when it pins none.
function pinnedKobble(project: string): string | null {
  const file = join(project, "package.json");
  if (!existsSync(file)) return null;
  const data = JSON.parse(readFileSync(file, "utf8")) as Record<
    string,
    Record<string, string> | undefined
  >;
  return (
    data.optionalDependencies?.[CORE_PACKAGE] ??
    data.devDependencies?.[CORE_PACKAGE] ??
    data.dependencies?.[CORE_PACKAGE] ??
    null
  );
}

// github:owner/name → owner/name
const KOBBLE_REPOSITORY = RELEASE_SOURCE.replace(/^github:/, "");

// github:owner/name → https://github.com/owner/name.git
function repositoryUrl(): string {
  return `https://github.com/${KOBBLE_REPOSITORY}.git`;
}

// Kobble's own releases, through the code host of the factory's `code`
// slot; none before there is a factory, or without a code host.
function kobbleReleases(session: Session, hosts: CodeHosts) {
  const host = codeHostFor(
    join(session.options.project, FACTORY_FOLDER),
    session.options.available.extensions,
    hosts,
    KOBBLE_REPOSITORY,
  );
  return "problem" in host ? null : host.releases;
}
