import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { resolveCommand } from "../src/index.ts";

// npm and npx run through this computer's Node, so Windows, which has only
// npm.cmd and npx.cmd, starts them like every other system.

const cliOf = (name: string) =>
  join(
    dirname(process.execPath),
    "node_modules",
    "npm",
    "bin",
    `${name}-cli.js`,
  );

test("node runs as this computer's Node", () => {
  assert.deepEqual(resolveCommand(["node", "start.js"]), {
    file: process.execPath,
    args: ["start.js"],
  });
});

for (const name of ["npm", "npx"]) {
  test(`${name} runs its JavaScript through Node when Node has it`, (t) => {
    if (!existsSync(cliOf(name))) {
      t.skip(`this Node has no ${name}-cli.js next to it`);
      return;
    }
    assert.deepEqual(resolveCommand([name, "--yes", "something"]), {
      file: process.execPath,
      args: [cliOf(name), "--yes", "something"],
    });
  });
}

test("any other program runs as it is named", () => {
  assert.deepEqual(resolveCommand(["gh", "pr", "list"]), {
    file: "gh",
    args: ["pr", "list"],
  });
});
