// What a skill of the build line says, for "How it builds": its SKILL.md
// as the factory ships it (the skills package), without its frontmatter.

import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { skillsFolder } from "@software-factory/skills";

import { Refused } from "../../refused.ts";

export type SkillText = { name: string; text: string };

// The text after the frontmatter.
function body(text: string): string {
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n/.exec(text);
  return (match ? text.slice(match[0].length) : text).trim();
}

export function skillText(name: string, folder = skillsFolder): SkillText {
  if (!/^[a-z][a-z0-9-]*$/.test(name)) throw new Refused("Say which skill.");
  const file = join(folder, name, "SKILL.md");
  if (!existsSync(file)) throw new Refused(`There is no skill "${name}".`);
  return { name, text: body(readFileSync(file, "utf8")) };
}
