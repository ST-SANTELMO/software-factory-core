// Where prototypes live, for the `software-factory prototype` command
// (command.ts) and for prototype mode in Kobble (mode.ts): each in its own
// copy of the project's code, a git worktree next to the project in
// `<project>-prototypes/`, so the owner's folder, its branch and its data
// are never touched. A card's prototype is on the branch
// `factory/issue-<number>`; a version of an idea on `factory/<idea>/<key>`.
// What running one means is the project's own: the company file's
// `prototype` commands, run in the copy, which tell them which copy it is
// in FACTORY_* variables.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";

import { type Company, readCompany, Workspace } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";

import { baseBranchOf } from "../base-branch.ts";
import { Refused } from "../refused.ts";

export type PrototypeCopy = {
  // What it is, in words: "card #7", "version B of “wish”".
  name: string;
  branch: string;
  folder: string;
  // What the project's commands are told, besides FACTORY_PROJECT.
  env: Record<string, string>;
};

// The line a start command prints to say where the running prototype is:
// `FACTORY_URL=http://localhost:5301`. The last one counts.
const URL_LINE = /^FACTORY_URL=(https?:\/\/\S+)\s*$/;

export function urlIn(line: string): string | null {
  return URL_LINE.exec(line.trim())?.[1] ?? null;
}

// The copies live next to the project, in `<project>-prototypes/`.
export function homeOf(project: string): string {
  return join(dirname(project), `${basename(project)}-prototypes`);
}

export function cardCopy(project: string, number: number): PrototypeCopy {
  const branch = `factory/issue-${String(number)}`;
  const folder = join(homeOf(project), `issue-${String(number)}`);
  return {
    name: `card #${String(number)}`,
    branch,
    folder,
    env: { FACTORY_CARD: String(number), ...envOf(project, branch, folder) },
  };
}

// The branch of a new version: `factory/<idea>/<key>`, the key in small
// letters (`factory/wish/b`).
export function versionBranch(idea: string, key: string): string {
  return `factory/${idea}/${key.toLowerCase()}`;
}

// A version's copy, in `<project>-prototypes/<idea>/<key>`, on its branch.
export function versionCopy(
  project: string,
  idea: string,
  key: string,
  branch = versionBranch(idea, key),
): PrototypeCopy {
  if (!/^[A-Za-z0-9][\w-]*$/.test(idea))
    throw new Refused(`“${idea}” cannot name an idea's prototypes.`);
  if (!/^[A-Za-z][A-Za-z0-9-]*$/.test(key))
    throw new Refused(`“${key}” cannot name a version.`);
  const folder = join(homeOf(project), idea, key.toLowerCase());
  return {
    name: `version ${key} of “${idea}”`,
    branch,
    folder,
    env: {
      FACTORY_IDEA: idea,
      FACTORY_VERSION: key,
      ...envOf(project, branch, folder),
    },
  };
}

function envOf(project: string, branch: string, folder: string) {
  return {
    FACTORY_BRANCH: branch,
    FACTORY_PROJECT: project,
    FACTORY_COPY: folder,
  };
}

// An idea's copies, once it is handed off or dropped: each copy taken off
// git's list of worktrees (its branch stays, on this computer and on
// origin), then the idea's folder with what the project's commands left
// beside them (a demo project, say).
export function removeIdeaCopies(project: string, idea: string): void {
  if (!/^[A-Za-z0-9][\w-]*$/.test(idea)) return;
  const folder = join(homeOf(project), idea);
  if (!existsSync(folder)) return;
  for (const entry of readdirSync(folder)) {
    const copy = join(folder, entry);
    if (!existsSync(join(copy, ".git"))) continue;
    try {
      git(project, ["worktree", "remove", "--force", copy]);
    } catch {
      // Removed with the folder below; prune forgets it.
    }
  }
  rmSync(folder, { recursive: true, force: true });
  try {
    git(project, ["worktree", "prune"]);
  } catch {
    // Nothing to forget.
  }
}

// A version's copy as a working copy (core's Workspace): made when it is not
// there yet, on the version's branch (this computer's, else the one a
// teammate pushed to origin), or a new branch from the latest main.
export async function versionWorkspace(
  project: string,
  copy: PrototypeCopy,
): Promise<Workspace> {
  const baseBranch = await baseBranchOf(project);
  const workspace = new Workspace(
    {
      source: project,
      workspaces: dirname(copy.folder),
      baseBranch,
    },
    basename(copy.folder),
  );
  if (existsSync(copy.folder)) return workspace;
  try {
    await workspace.prepareLocalBranch(copy.branch);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Refused(
      `The copy of ${copy.name} could not be made: ${copyProblem(message, baseBranch)}`,
    );
  }
  return workspace;
}

// Why git could not make a copy, in plain words: the two a new project
// meets (no git yet, no base branch yet), else git's own last line without
// the command and folder in front of it.
export function copyProblem(message: string, baseBranch: string): string {
  if (/not a git repository/i.test(message))
    return "the project folder is not a git repository yet. Someone on the team sets it up with git and a first commit.";
  if (
    /invalid reference|unknown revision|not a valid object name/i.test(message)
  )
    return `the project has no “${baseBranch}” branch to start from yet. Someone on the team makes a first commit on it.`;
  const last = message.trim().split("\n").at(-1) ?? message;
  return last.replace(/^git .*? failed: /, "").replace(/^fatal: /, "");
}

export function companyOf(root: string): Company {
  const read = readCompany(join(root, "factory.json"));
  if ("problem" in read) throw new Refused(read.problem);
  return read.company;
}

export function git(cwd: string, args: string[]): string {
  const result = spawnSync(GIT, args, { cwd, encoding: "utf8" });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Refused(
      `git ${args.slice(0, 2).join(" ")} failed: ${(result.stderr || result.stdout).trim()}`,
    );
  return result.stdout;
}

// One word for a shell, so an option with spaces or quotes stays one option.
export function shellWord(word: string): string {
  return `'${word.replaceAll("'", "'\\''")}'`;
}

// The words a project's command is said with, for the person.
export const NO_START =
  'Nothing starts in it: name the project\'s start command in factory.json ("prototype": { "start": "…" }).';
