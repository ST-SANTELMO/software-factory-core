import assert from "node:assert/strict";
import { test } from "node:test";

import { flowView } from "../src/flow-view.ts";
import { extension as factory } from "../src/extensions/factory/index.ts";
import { extension as testing } from "../src/extensions/testing/index.ts";
import { skillText } from "../src/extensions/factory/skill-text.ts";

// What a skill of the build line says: its own SKILL.md, without its
// frontmatter; every skill the line names is one.

test("a skill is read without its frontmatter", () => {
  const read = skillText("record-learnings");
  assert.ok(!read.text.startsWith("---"));
  assert.match(read.text, /design guide/);
});

test("every skill on the line has its own SKILL.md", () => {
  const view = flowView([factory, testing]);
  for (const step of [...view.line, ...view.fixers])
    if (step.skill) assert.ok(skillText(step.skill).text.length > 0, step.id);
});

test("a skill that is not one is refused", () => {
  assert.throws(() => skillText("nothing-here"), /no skill/);
  assert.throws(() => skillText("../factory"), /which skill/);
});
