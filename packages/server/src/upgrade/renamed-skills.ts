// The skills of the build line got the names of its steps (implement,
// refactor, demo, record-learnings): the agents' ground rules (AGENTS.md)
// name them by their new names. Every upgrade does it, whatever version it
// comes from, like the skill folders themselves (install-skills.ts).

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Migrated = { done: string[]; left: string[] };

const RENAMED_SKILLS: [string, string][] = [
  ["build-test-first", "implement"],
  ["review-structure", "refactor"],
  ["show-result", "demo"],
  ["update-context", "record-learnings"],
];

export function renamedSkills(root: string): Migrated {
  const file = join(root, "AGENTS.md");
  if (!existsSync(file)) return { done: [], left: [] };
  const read = readFileSync(file, "utf8");
  const changed = RENAMED_SKILLS.reduce(
    (text, [old, now]) => text.replaceAll(`\`${old}\``, `\`${now}\``),
    read,
  );
  if (changed === read) return { done: [], left: [] };
  writeFileSync(file, changed);
  return {
    done: ["The agents' ground rules name the skills by their new names."],
    left: [],
  };
}
