import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { installSkills } from "../src/install-skills.ts";

// The skills, where the coding agents in the project find them.

function skills(): string {
  const from = mkdtempSync(join(tmpdir(), "skills-"));
  for (const name of ["build", "plan"]) {
    mkdirSync(join(from, name));
    writeFileSync(join(from, name, "SKILL.md"), `# ${name} v1\n`);
  }
  return from;
}

const read = (...path: string[]) => readFileSync(join(...path), "utf8");

test("the skills go where Claude Code and Codex look, and the factory's always win", () => {
  const from = skills();
  const project = mkdtempSync(join(tmpdir(), "project-"));
  // The project's own skill called plan, for Codex, is moved aside.
  mkdirSync(join(project, ".agents", "skills", "plan"), { recursive: true });
  writeFileSync(
    join(project, ".agents", "skills", "plan", "SKILL.md"),
    "mine\n",
  );

  assert.deepEqual(installSkills(project, from), [
    join(".claude", "skills", "build"),
    join(".claude", "skills", "plan"),
    join(".agents", "skills", "build"),
    join(".agents", "skills", "plan"),
  ]);
  assert.equal(
    read(project, ".claude", "skills", "plan", "SKILL.md"),
    "# plan v1\n",
  );
  assert.equal(
    read(project, ".agents", "skills", "plan", "SKILL.md"),
    "# plan v1\n",
  );
  assert.equal(
    read(project, "factory", "replaced-skills", "agents", "plan", "SKILL.md"),
    "mine\n",
  );
  assert.ok(
    existsSync(
      join(project, ".claude", "skills", "plan", ".from-software-factory"),
    ),
  );

  // An upgrade replaces the factory's copies as a whole: an edit made in
  // the project and a file the new version dropped are both gone.
  writeFileSync(join(from, "build", "SKILL.md"), "# build v2\n");
  writeFileSync(join(project, ".claude", "skills", "build", "extra.md"), "x");
  writeFileSync(join(project, ".claude", "skills", "plan", "SKILL.md"), "edit");
  installSkills(project, from);
  assert.equal(
    read(project, ".claude", "skills", "build", "SKILL.md"),
    "# build v2\n",
  );
  assert.ok(
    !existsSync(join(project, ".claude", "skills", "build", "extra.md")),
  );
  assert.equal(
    read(project, ".claude", "skills", "plan", "SKILL.md"),
    "# plan v1\n",
  );
});

test("a skill the factory no longer ships leaves; the project's own stay", () => {
  const from = skills();
  const project = mkdtempSync(join(tmpdir(), "project-"));
  installSkills(project, from);
  // The factory renames build to implement; the team has its own skill too.
  mkdirSync(join(from, "implement"));
  writeFileSync(join(from, "implement", "SKILL.md"), "# implement\n");
  rmSync(join(from, "build"), { recursive: true });
  mkdirSync(join(project, ".claude", "skills", "ours"));
  writeFileSync(join(project, ".claude", "skills", "ours", "SKILL.md"), "o");

  installSkills(project, from);
  for (const folder of [".claude", ".agents"]) {
    assert.ok(!existsSync(join(project, folder, "skills", "build")));
    assert.ok(existsSync(join(project, folder, "skills", "implement")));
  }
  assert.equal(read(project, ".claude", "skills", "ours", "SKILL.md"), "o");
});
