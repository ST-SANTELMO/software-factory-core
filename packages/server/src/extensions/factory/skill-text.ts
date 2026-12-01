// What a skill of the build line says, for "How it builds": its SKILL.md
// as the factory ships it (the skills package). Some of the line's skills
// are still known by another name, or are still a section of the board
// guide (factory/board.md); until they get their own folders, their words
// come from there, and the answer says where.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { skillsFolder } from "@software-factory/skills";

import { Refused } from "../../refused.ts";

// Where each of the line's skills is written today.
const TODAY: Record<string, { skill: string; section?: string }> = {
  implement: { skill: "build-test-first" },
  refactor: { skill: "review-structure" },
  demo: { skill: "show-result" },
  "record-learnings": { skill: "update-context" },
  "resolve-conflicts": { skill: "factory", section: "Bringing main in" },
  "fix-checks": {
    skill: "factory",
    section: "The checks before the pull request",
  },
};

export type SkillText = {
  name: string;
  // Where its words are today, when not in a folder of its own name.
  from: string | null;
  text: string;
};

// The text after the frontmatter.
function body(text: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text);
  return (match ? text.slice(match[0].length) : text).trim();
}

// One `## ` section of a guide, with its heading.
function section(text: string, heading: string): string {
  const lines = text.split(/\r?\n/);
  const start = lines.findIndex((line) => line === `## ${heading}`);
  if (start < 0) return "";
  const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
  return lines
    .slice(start, end < 0 ? lines.length : end)
    .join("\n")
    .trim();
}

export function skillText(name: string, folder = skillsFolder): SkillText {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Refused("Say which skill.");
  const own = join(folder, name, "SKILL.md");
  if (existsSync(own))
    return { name, from: null, text: body(readFileSync(own, "utf8")) };
  const today = TODAY[name];
  if (!today) throw new Refused(`There is no skill "${name}".`);
  if (!today.section) {
    const file = join(folder, today.skill, "SKILL.md");
    return { name, from: today.skill, text: body(readFileSync(file, "utf8")) };
  }
  const guide = readFileSync(join(folder, today.skill, "board.md"), "utf8");
  return {
    name,
    from: `${today.skill}/board.md · ${today.section}`,
    text: section(guide, today.section),
  };
}
