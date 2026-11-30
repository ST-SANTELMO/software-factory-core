// The spec written at hand-off: Claude Code writes the short card the
// builder builds from (guide handoff-spec.md): what was planned, at the
// level it was planned, from the exploration's conversation, its board, the
// agreed prototype and the files its branch changed, ending with how long
// the builder will likely need, compared with its last built cards. It does not read the
// code: the builder does, when it builds. The fixed summary
// (handoffText) is what it starts from, and what the card gets when it
// cannot write.

import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Claude, Exploration, KobbleStore } from "@software-factory/core";
import { GIT } from "@software-factory/knowledge-base";
import { guidesFolder } from "@software-factory/skills";

import { boardText } from "./board-things.ts";
import { pastBuildsText } from "./estimate.ts";
import { productPicture } from "./product-picture.ts";
import type { PastBuild } from "../../plugs/work.ts";

const TIME_LIMIT_MS = 5 * 60_000;
// Shorter than this is not a spec.
const LEAST_SPEC = 400;

export type SpecInput = {
  exploration: Exploration;
  // The fixed summary: problem, question, agreed prototype, what was learned.
  summary: string;
  // The agreed prototype's branch; none when the idea changes no screen.
  branch?: string;
  // The last cards the builder built, to estimate this one by.
  past?: PastBuild[];
  // Minutes of building over which it is split into parts; 0 or none never.
  limit?: number;
};

export type SpecWriter = (input: SpecInput) => Promise<string | null>;

export function specWriter(options: {
  claude: Claude;
  project: string;
  root: string;
  store: () => KobbleStore;
  onActivity?: (line: string) => void;
}): SpecWriter {
  return async ({ exploration, summary, branch, past = [], limit = 0 }) => {
    const store = options.store();
    const said = store
      .conversation(exploration.id)
      .messages.map(
        (m) => `${m.from === "kobold" ? "Explorer" : "Team"}: ${m.text}`,
      );
    const prompt = [
      `Write the spec for exploration ${exploration.id}, "${exploration.title}", as the guide says. Today is ${new Date().toISOString().slice(0, 10)}.`,
      "",
      "## What was agreed, in short",
      summary,
      "",
      "## The board",
      boardText(exploration, store.board(exploration.id)),
      "",
      "## The conversation",
      ...(said.length > 0 ? said : ["(none)"]),
      "",
      ...(branch
        ? [
            `## The files the prototype's branch \`${branch}\` changes`,
            changesOf(options.project, branch),
          ]
        : [
            "## No prototype",
            "It changes no screen: the board says what to build.",
          ]),
      "",
      "## The products",
      productPicture(options.root, options.project),
      "",
      "## The last cards the builder built (minutes at work)",
      pastBuildsText(past),
      "",
      "## The team's limit for one card",
      limitText(limit),
    ].join("\n");
    const result = await options.claude.run({
      cwd: options.project,
      prompt,
      readOnly: true,
      tools: [],
      deny: ["Read(**/.env*)"],
      instructions: readFileSync(join(guidesFolder, "handoff-spec.md"), "utf8"),
      session: { id: randomUUID(), resume: false },
      timeLimitMs: TIME_LIMIT_MS,
      onActivity: options.onActivity ?? (() => {}),
    });
    const spec = result.ok ? result.text.trim() : "";
    return spec.length >= LEAST_SPEC ? spec : null;
  };
}

// The files the branch changed, since where it left the project's branch.
function changesOf(project: string, branch: string): string {
  const git = (...args: string[]) =>
    execFileSync(GIT, args, {
      cwd: project,
      encoding: "utf8",
      maxBuffer: 64 * 1024 * 1024,
    });
  try {
    return git("diff", "--stat", `HEAD...${branch}`);
  } catch {
    return "(The branch could not be read here.)";
  }
}

// The team's limit, as the spec writer reads it: over it, the parts.
function limitText(limit: number): string {
  return limit > 0
    ? `${String(limit)} minutes: over it, add the parts after the estimate (SPLIT), as the guide says.`
    : "None: never split it.";
}
