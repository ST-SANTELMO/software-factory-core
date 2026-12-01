import assert from "node:assert/strict";
import { test } from "node:test";

import type { FlowStep, FlowView } from "../src/api/schemas/flow.ts";
import {
  asksOwner,
  flowLayout,
  FROM_TODO,
  outcomesOf,
  TO_REVIEW,
} from "../src/extensions/factory/flow-layout.ts";

const step = (id: string, more: Partial<FlowStep> = {}): FlowStep => ({
  id,
  name: id.toUpperCase(),
  about: "",
  phase: "build",
  who: "agent",
  icon: "code",
  by: "factory",
  skill: null,
  does: [],
  limit: null,
  fail: null,
  fixes: null,
  replaces: null,
  ...more,
});

const VIEW: FlowView = {
  line: [
    step("take", { phase: "prepare", who: "runner" }),
    step("implement", { fail: { when: "blocked", back: null, rounds: null } }),
    step("checks", { phase: "verify", who: "runner" }),
    step("persona", {
      phase: "test",
      by: "testing",
      fail: { when: "bug", back: "implement", rounds: 2 },
    }),
  ],
  fixers: [
    step("fix", {
      phase: "verify",
      fixes: { step: "checks", when: "red", rounds: 3 },
      fail: { when: "still red", back: null, rounds: null },
    }),
    step("lost", { fixes: { step: "gone", when: "x", rounds: 1 } }),
  ],
};

test("the line runs left to right from To do to Review, fixers under their step", () => {
  const { spots } = flowLayout(VIEW);
  const at = (id: string) => spots.find((spot) => spot.id === id);
  assert.deepEqual(
    spots.filter((spot) => spot.y === 0).map((spot) => spot.id),
    [FROM_TODO, "take", "implement", "checks", "persona", TO_REVIEW],
  );
  const xs = spots.filter((spot) => spot.y === 0).map((spot) => spot.x);
  assert.deepEqual(
    xs,
    [...xs].sort((a, b) => a - b),
  );
  assert.equal(at("fix")?.x, at("checks")?.x);
  assert.ok((at("fix")?.y ?? 0) > 0);
  assert.equal(at("lost"), undefined);
});

test("each phase spans its steps, with room between phases", () => {
  const { phases, spots } = flowLayout(VIEW);
  assert.deepEqual(
    phases.map((span) => span.phase),
    ["prepare", "build", "verify", "test"],
  );
  const take = spots.find((spot) => spot.id === "take");
  assert.equal(phases[0]?.from, take?.x);
  assert.ok((phases[1]?.from ?? 0) > (phases[0]?.to ?? 0));
});

test("the arrows: along the line, to a fixer and back, and back over the top", () => {
  const { links } = flowLayout(VIEW);
  const of = (from: string, to: string) =>
    links.find((link) => link.from === from && link.to === to);
  assert.equal(of(FROM_TODO, "take")?.fail, false);
  assert.equal(of("persona", TO_REVIEW)?.out, "r");
  assert.deepEqual(
    [of("checks", "fix")?.label, of("checks", "fix")?.fail],
    ["red · ≤3", true],
  );
  assert.equal(of("fix", "checks")?.fail, false);
  const back = of("persona", "implement");
  assert.deepEqual(
    [back?.out, back?.into, back?.label],
    ["t", "t", "bug · ≤2"],
  );
  assert.ok((back?.offset ?? 0) > 0);
});

test("a step with a failure can stop and ask; where each failure goes", () => {
  const [take, implement, checks, persona] = VIEW.line;
  assert.equal(asksOwner(take as FlowStep), false);
  assert.equal(asksOwner(implement as FlowStep), true);
  assert.deepEqual(outcomesOf(checks as FlowStep, VIEW), [
    { when: "red", to: "FIX", rounds: 3 },
  ]);
  assert.deepEqual(outcomesOf(persona as FlowStep, VIEW), [
    { when: "bug", to: "IMPLEMENT", rounds: 2 },
  ]);
  assert.deepEqual(outcomesOf(implement as FlowStep, VIEW), [
    { when: "blocked", to: null, rounds: null },
  ]);
});
