import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { renamedSkills } from "../src/upgrade/renamed-skills.ts";

// The agents' ground rules name the build line's skills by their new names.

test("the old skill names in AGENTS.md become the new ones, once", () => {
  const root = mkdtempSync(join(tmpdir(), "factory-"));
  writeFileSync(
    join(root, "AGENTS.md"),
    "Routes `plan` → `build-test-first` → `review-structure` → `show-result` → `update-context`. Our own build-test-first notes.\n",
  );
  assert.deepEqual(renamedSkills(root).done.length, 1);
  assert.equal(
    readFileSync(join(root, "AGENTS.md"), "utf8"),
    "Routes `plan` → `implement` → `refactor` → `demo` → `record-learnings`. Our own build-test-first notes.\n",
  );
  assert.deepEqual(renamedSkills(root), { done: [], left: [] });
});

test("without AGENTS.md there is nothing to do", () => {
  const root = mkdtempSync(join(tmpdir(), "factory-"));
  assert.deepEqual(renamedSkills(root), { done: [], left: [] });
});
