import assert from "node:assert/strict";
import { test } from "node:test";

import { defineExtension, type FlowStepFile, orderFlow } from "../src/index.ts";

// The build line: Factory's steps in the order it declares them, other
// extensions' steps placed by the neighbours they name, a step that replaces
// another in its place, and the fixers beside the steps they fix.

const step = (id: string, more: Partial<FlowStepFile> = {}): FlowStepFile => ({
  id,
  name: id.toUpperCase(),
  about: `What ${id} does.`,
  phase: "build",
  who: "agent",
  icon: "code",
  ...more,
});

const extensionsOf = (...list: [string, FlowStepFile[]][]) =>
  list.map(([id, flow]) => defineExtension({ id, name: id, about: id, flow }));

const idsOf = (line: { id: string }[]) => line.map((one) => one.id);

const FACTORY: [string, FlowStepFile[]] = [
  "factory",
  [
    step("take", { who: "runner", icon: "inbox" }),
    step("implement"),
    step("checks", { who: "runner", icon: "checks" }),
    step("fix", { fixes: { step: "checks", when: "red", rounds: 3 } }),
    step("demo", { fail: { when: "broken", back: "implement", rounds: 1 } }),
    step("pull-request", { who: "runner", icon: "pull-request" }),
  ],
];

test("Factory's steps stay in the order it declares, fixers beside them", () => {
  const { line, fixers } = orderFlow(extensionsOf(FACTORY));
  assert.deepEqual(idsOf(line), [
    "take",
    "implement",
    "checks",
    "demo",
    "pull-request",
  ]);
  assert.deepEqual(idsOf(fixers), ["fix"]);
  assert.equal(fixers[0]?.fixes?.rounds, 3);
  assert.ok(line.every((one) => one.by === "factory"));
});

test("another extension's step goes after or before the step it names", () => {
  const { line } = orderFlow(
    extensionsOf(
      ["security", [step("scan", { after: ["checks"] })]],
      FACTORY,
      ["docs", [step("write-docs", { before: ["pull-request"] })]],
      ["late", [step("tidy")]],
    ),
  );
  assert.deepEqual(idsOf(line), [
    "take",
    "implement",
    "checks",
    "scan",
    "demo",
    "write-docs",
    "pull-request",
    "tidy",
  ]);
  assert.equal(line.find((one) => one.id === "scan")?.by, "security");
});

test("a step that replaces another takes its place; a missing one is left out", () => {
  const { line } = orderFlow(
    extensionsOf(
      ["testing", [step("persona-test", { replaces: "demo" })]],
      FACTORY,
      ["odd", [step("nothing", { replaces: "not-there" })]],
    ),
  );
  assert.deepEqual(idsOf(line), [
    "take",
    "implement",
    "checks",
    "persona-test",
    "pull-request",
  ]);
});

test("a fixer for a step that is not on the line is left out", () => {
  const { fixers } = orderFlow(
    extensionsOf(FACTORY, [
      "odd",
      [step("fix-missing", { fixes: { step: "gone", when: "red" } })],
    ]),
  );
  assert.deepEqual(idsOf(fixers), ["fix"]);
});

test("an extension without steps adds none", () => {
  assert.deepEqual(orderFlow(extensionsOf(["quiet", []])), {
    line: [],
    fixers: [],
  });
});
