// Making one prototype: its copy of the code (it runs meanwhile, so the
// team watches it change), the maker asked with the explore skill, its own
// tool to look and a browser to click through it, in the conversation it
// keeps for that prototype; then started again so the newest runs, made to
// look once when it did not, and what it made committed, pushed and told
// (made.ts).

import { readFileSync, writeFileSync } from "node:fs";

import {
  type Board,
  type Claude,
  doingOf,
  type Exploration,
  makerModel,
} from "@software-factory/core";

import { versionCopy, versionWorkspace } from "../../prototypes/copies.ts";
import type { PrototypeMode } from "../../prototypes/mode.ts";
import type { Browser } from "../../kobble/browser.ts";
import type { Photograph } from "../../kobble/usage-pictures.ts";
import { lookAndFix, type Looks } from "./looks.ts";
import { type Failed, finishMaking, type Ready } from "./made.ts";
import { askerFor, type MakerDesk } from "./maker-desk.ts";
import { askFor } from "./making-words.ts";
import { dropAsked, keepAsked } from "./cut-off.ts";
import { codeMaps } from "./product-picture.ts";
import type { Made } from "./versions.ts";

type MakeOn = {
  project: string;
  root: string;
  claude: Claude;
  browser?: () => Promise<Browser>;
  photograph?: Photograph;
  mode: PrototypeMode;
  desk: MakerDesk;
  ready: Ready;
  failed: Failed;
  exploration: Exploration;
  board: Board;
  made: Made;
  change: string | undefined;
  // Where to start, from what the kobold who asked for it read.
  start?: string;
  // Works out how to start the app, when the project has no start command.
  setUp: () => Promise<void>;
  // Picked up after the factory closed on it (cut-off.ts).
  resumed?: boolean;
  mark: (now: { opens?: string; states?: string[] }) => void;
  look: () => Promise<Looks>;
};

// The maker's browser, open while it makes the prototype; without one (none
// could start) it still makes it, and only looks at pictures.
export async function makeOne(on: MakeOn): Promise<void> {
  const browser = on.browser ? await on.browser().catch(() => null) : null;
  try {
    await makeWith(on, browser);
  } finally {
    browser?.close();
    dropAsked(on.project, on.exploration.id, on.made);
  }
}

async function makeWith(on: MakeOn, browser: Browser | null): Promise<void> {
  const { mode, desk, exploration, made, change } = on;
  const { key } = made;
  const copy = versionCopy(on.project, exploration.id, key, made.branch);
  const workspace = await versionWorkspace(on.project, copy);
  // No start command yet: Tinker works one out first (once, for the whole
  // team), so the prototype can run while it is made.
  if (!mode.canStart()) await on.setUp();
  // It runs while it is made: the team watches it change.
  if (mode.canStart()) mode.start(exploration.id, key).catch(() => undefined);
  // The conversation and what was asked are saved beside the copy at once,
  // so a maker the server closed on continues them after its restart.
  const savedAt = `${copy.folder}.maker-session`;
  const session = sessionKept(on, savedAt);
  const ask = askerFor({
    claude: on.claude,
    folder: copy.folder,
    model: makerModel(on.root),
    session,
    mcp: desk.mcpFor(exploration.id, key),
    browser: browser
      ? { name: "browser", url: browser.url, headers: {} }
      : undefined,
    onStep: stepsInto(mode, exploration.id, key),
    onFresh: (fresh) => {
      desk.use(exploration.id, key, fresh);
      saveSession(savedAt, fresh);
    },
  });
  const asked = askedOf(on);
  let result: Awaited<ReturnType<typeof lookAndFix>>;
  try {
    const first = await ask(asked, false);
    // Started again, so what runs is the newest, server and all (a page
    // reloads by itself as files change, a server does not).
    await mode.stop(exploration.id, key);
    result = await lookAndFix(first, {
      ask: (prompt) => ask(prompt, true),
      look: on.look,
      looked: () => desk.hasLooked(exploration.id, key),
      opens: (page) => {
        on.mark({ opens: page });
      },
      states: (states) => {
        on.mark({ states });
      },
    });
  } finally {
    saveSession(savedAt, desk.done(exploration.id, key));
  }
  on.mark({});
  await finishMaking({
    mode,
    workspace,
    exploration: exploration.id,
    made,
    change,
    result,
    ready: on.ready,
    failed: on.failed,
    look: on.look,
  });
}

// What the maker is asked, with where it starts when the explorer said.
function askedOf(on: MakeOn): string {
  return askFor(on.exploration, on.board, on.made, {
    change: on.change,
    resumed: on.resumed === true,
    maps: codeMaps(on.root, on.project),
    ...(on.start ? { start: on.start } : {}),
  });
}

// The maker's conversation (the one it had, after a restart) and what it is
// asked, both saved before it starts.
function sessionKept(on: MakeOn, savedAt: string) {
  const { exploration, made } = on;
  const session = on.desk.sessionFor(
    exploration.id,
    made.key,
    savedSession(savedAt),
  );
  saveSession(savedAt, session.id);
  keepAsked(on.project, exploration.id, made, on.change);
  return session;
}

// Each step the maker takes, kept with the prototype's run (the last 60).
export function stepsInto(
  mode: PrototypeMode,
  exploration: string,
  key: string,
) {
  return (line: string) => {
    const { steps } = mode.runOf(exploration, key);
    // A line that is not an action (the kobold's own words) leaves the kind.
    const doing = doingOf(line);
    mode.set(exploration, key, {
      activity: line.slice(0, 80),
      ...(doing ? { doing } : {}),
      steps: [...steps, line.slice(0, 200)].slice(-60),
    });
  };
}

function savedSession(file: string): string | null {
  try {
    const id = readFileSync(file, "utf8").trim();
    return /^[\w-]+$/.test(id) ? id : null;
  } catch {
    return null;
  }
}

function saveSession(file: string, session: string | null): void {
  if (!session) return;
  try {
    writeFileSync(file, session);
  } catch {
    // Not saved: the next maker after a restart starts a new conversation.
  }
}
