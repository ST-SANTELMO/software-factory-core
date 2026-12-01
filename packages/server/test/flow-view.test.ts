import assert from "node:assert/strict";
import { test } from "node:test";

import { extension as factory } from "../src/extensions/factory/index.ts";
import { extension as testing } from "../src/extensions/testing/index.ts";
import { type FlowView, flowView } from "../src/flow-view.ts";

function stepOf(view: FlowView, id: string) {
  const step = view.line.find((one) => one.id === id);
  assert.ok(step, `no step ${id}`);
  return step;
}

// The build line the Flow tab shows: Factory's own, and with Testing on,
// its persona test in the place of the demo.

test("Factory's line goes from taking the card to the pull request", () => {
  const view = flowView([factory]);
  assert.deepEqual(
    view.line.map((step) => step.id),
    [
      "take",
      "sync",
      "implement",
      "refactor",
      "checks",
      "demo",
      "record-learnings",
      "pull-request",
    ],
  );
  assert.deepEqual(
    view.fixers.map((step) => [step.id, step.fixes]),
    [
      ["resolve-conflicts", { step: "sync", when: "conflict", rounds: 1 }],
      ["fix-checks", { step: "checks", when: "red", rounds: 3 }],
    ],
  );
  const implement = stepOf(view, "implement");
  assert.equal(implement.who, "agent");
  assert.equal(implement.skill, "implement");
  assert.deepEqual(implement.fail, {
    when: "blocked",
    back: null,
    rounds: null,
  });
  const take = stepOf(view, "take");
  assert.equal(take.who, "runner");
  assert.equal(take.skill, null);
  assert.ok(take.does.length > 0);
});

test("with Testing on, the persona test takes the demo's place", () => {
  const view = flowView([factory, testing]);
  const ids = view.line.map((step) => step.id);
  assert.ok(!ids.includes("demo"));
  assert.equal(ids.indexOf("persona-test"), ids.indexOf("checks") + 1);
  const persona = stepOf(view, "persona-test");
  assert.equal(persona.by, "testing");
  assert.equal(persona.replaces, "Demo");
  assert.deepEqual(persona.fail, {
    when: "bug",
    back: "implement",
    rounds: 2,
  });
});
