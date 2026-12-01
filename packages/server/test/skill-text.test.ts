import assert from "node:assert/strict";
import { test } from "node:test";

import { skillText } from "../src/extensions/factory/skill-text.ts";

// What a skill of the build line says: its own SKILL.md, or where its words
// are today (an older name, or a section of the board guide).

test("a skill with its own folder is read without its frontmatter", () => {
  const read = skillText("persona-test");
  assert.equal(read.from, null);
  assert.ok(!read.text.startsWith("---"));
  assert.ok(read.text.length > 0);
});

test("a skill still known by another name is read from there", () => {
  const read = skillText("record-learnings");
  assert.equal(read.from, "update-context");
  assert.match(read.text, /knowledge base/);
});

test("a skill still in the board guide is its section there", () => {
  const read = skillText("resolve-conflicts");
  assert.equal(read.from, "factory/board.md · Bringing main in");
  assert.ok(read.text.startsWith("## Bringing main in"));
  assert.ok(!read.text.includes("## Review comments"));
  assert.ok(skillText("fix-checks").text.startsWith("## The checks"));
});

test("a skill that is not one is refused", () => {
  assert.throws(() => skillText("nothing-here"), /no skill/);
  assert.throws(() => skillText("../factory"), /which skill/);
});
