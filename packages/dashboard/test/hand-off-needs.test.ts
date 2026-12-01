import assert from "node:assert/strict";
import { test } from "node:test";

import type { Thing } from "../src/extensions/explorations/board/nodes.ts";
import { handOffMissing } from "../src/extensions/explorations/hand-off-needs.ts";

// Hand off stays off until the board holds what the builder builds from, and
// the page says which of these is missing.

const thing = (fields: object): Thing => fields as Thing;
const prototype = (fields: object = {}) =>
  thing({ kind: "prototype", key: "A", agreed: false, ...fields });
const variants = [{ key: "A" }, { key: "B" }];

test("a board with a prototype that nobody agreed asks for it", () => {
  assert.equal(
    handOffMissing([thing({ kind: "choice", agreed: true }), prototype()]),
    "prototype",
  );
});

test("an agreed prototype with several variants asks for the variant", () => {
  assert.equal(
    handOffMissing([prototype({ agreed: true, variants })]),
    "variant",
  );
  assert.equal(
    handOffMissing([prototype({ agreed: true, variants, variant: "B" })]),
    null,
  );
});

test("an agreed prototype of one way only is ready", () => {
  assert.equal(handOffMissing([prototype({ agreed: true })]), null);
});

test("without a prototype, the plan needs Product, UI/UX and Tech; with no plan, a picked choice", () => {
  const line = (text: string) => ({ id: "l-1", text, agreed: false });
  const card = {
    product: [line("Reminders")],
    uiux: [],
    tech: [],
    testing: [],
  };
  assert.equal(handOffMissing([], [], null), "something");
  assert.equal(
    handOffMissing([thing({ kind: "choice", chosen: "A" })], [], null),
    null,
  );
  assert.equal(handOffMissing([], [], card), "plan");
  const full = { ...card, uiux: [line("A switch")], tech: [line("A check")] };
  assert.equal(handOffMissing([], [], full), null);
  const asked = { ...full, tech: [{ ...line("A check"), questioned: true }] };
  assert.equal(
    handOffMissing([prototype({ agreed: true })], [], asked),
    "questioned",
  );
});

test("a prototype never made is left out, as the server leaves it out", () => {
  const unmade = ["A"];
  assert.equal(
    handOffMissing(
      [prototype({ agreed: false }), thing({ kind: "choice", chosen: "A" })],
      unmade,
    ),
    null,
  );
  assert.equal(
    handOffMissing([prototype({ agreed: false })], unmade),
    "something",
  );
});
