import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";

import { resolveCommand } from "../src/programs.ts";

// npm's own scripts next to this computer's Node.
const npmBin = join(dirname(process.execPath), "node_modules", "npm", "bin");

test("node runs through this computer's Node", () => {
  assert.deepEqual(resolveCommand(["node", "start.js"]), {
    file: process.execPath,
    args: ["start.js"],
  });
});

for (const tool of ["npm", "npx"]) {
  test(`${tool} runs its own script through Node, so Windows finds it too`, (t) => {
    const cli = join(npmBin, `${tool}-cli.js`);
    if (!existsSync(cli)) {
      t.skip(`no ${tool}-cli.js next to this Node`);
      return;
    }
    assert.deepEqual(resolveCommand([tool, "expo", "start"]), {
      file: process.execPath,
      args: [cli, "expo", "start"],
    });
  });
}

test("another program runs as it is", () => {
  assert.deepEqual(resolveCommand(["git", "status"]), {
    file: "git",
    args: ["status"],
  });
});
