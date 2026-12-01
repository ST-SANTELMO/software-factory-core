import assert from "node:assert/strict";
import { test } from "node:test";

import { floatingEnds } from "../src/lib/floating-edge.ts";

// An arrow meets each box on the side facing the other, whichever way they
// lie.

const box = (x: number, y: number) => ({ x, y, width: 100, height: 50 });

test("side by side, an arrow leaves on the right and comes in on the left", () => {
  const ends = floatingEnds(box(0, 0), box(300, 0));
  assert.equal(ends.sourceSide, "right");
  assert.equal(ends.targetSide, "left");
  assert.equal(ends.sx, 100);
  assert.equal(ends.tx, 300);
});

test("one under the other, it leaves at the bottom and comes in at the top", () => {
  const ends = floatingEnds(box(0, 0), box(0, 300));
  assert.equal(ends.sourceSide, "bottom");
  assert.equal(ends.targetSide, "top");
});

test("going back left, it leaves on the left", () => {
  const ends = floatingEnds(box(300, 0), box(0, 20));
  assert.equal(ends.sourceSide, "left");
  assert.equal(ends.targetSide, "right");
});
