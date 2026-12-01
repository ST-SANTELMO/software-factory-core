import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import {
  cardSpec,
  cardText,
  EMPTY_CARD,
  writeLines,
} from "../src/extensions/explorations/card.ts";
import { withPicture } from "../src/extensions/explorations/card-pictures.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { splitEstimate } from "../src/extensions/explorations/estimate.ts";

// The plan card's pictures: Mermaid diagrams that explain a part, drawn in
// the spec view and carried into the issue; the decided choices go with
// them, with their trade-offs.

const FLOW = "flowchart LR\n  A[Order] --> B[Reminder] --> C[Pickup]";

test("a picture is drawn, changed by its title, and taken off", () => {
  let card = withPicture(EMPTY_CARD, "tech", "Who talks to whom", FLOW);
  assert.deepEqual(card.pictures, [
    { area: "tech", title: "Who talks to whom", diagram: FLOW },
  ]);
  card = withPicture(
    card,
    "tech",
    "Who talks to whom",
    "flowchart TD\n  A --> B",
  );
  assert.equal(card.pictures?.length, 1);
  assert.match(JSON.stringify(card.pictures), /TD/);
  card = withPicture(card, "tech", "Who talks to whom", "  ");
  assert.deepEqual(card.pictures, []);
  assert.throws(
    () => withPicture(EMPTY_CARD, "tech", "x", "boxes A to B"),
    /Mermaid diagram/,
  );
  assert.throws(
    () => withPicture(EMPTY_CARD, "tech", "x", "flowchart LR\n```"),
    /without ```/,
  );
  let full = EMPTY_CARD;
  for (const title of ["a", "b", "c"])
    full = withPicture(full, "uiux", title, FLOW);
  assert.throws(() => withPicture(full, "uiux", "d", FLOW), /at most 3/);
});

test("the kobold reads which parts have pictures, and which still need one", () => {
  let card = writeLines(EMPTY_CARD, "uiux", [
    { text: "A switch" },
    { text: "A list" },
  ]);
  assert.match(cardText(card), /no picture yet/);
  card = withPicture(card, "uiux", "The screens", FLOW);
  assert.match(cardText(card), /pictures: “The screens”/);
});

test("the spec carries the pictures as Mermaid and the decisions with their trade-offs", () => {
  let card = writeLines(EMPTY_CARD, "tech", [
    { text: "A check every minute", agreed: true },
  ]);
  card = withPicture(card, "tech", "Who talks to whom", FLOW);
  card = { ...card, estimate: { low: 40, high: 70, like: [] } };
  const board = {
    things: [
      {
        id: "choice-1",
        kind: "choice",
        agreed: false,
        place: null,
        by: "kobold",
        title: "How is it sent?",
        options: [
          { key: "A", name: "Own list", difference: "" },
          { key: "B", name: "Service holds it", difference: "" },
        ],
        points: [{ label: "Cost | month", cells: { A: "Nothing", B: "Low" } }],
        chosen: "A",
        sources: [
          {
            url: "https://example.com/limits",
            title: "Limits",
            checked: "2026-11-30",
          },
        ],
      },
    ],
    links: [],
  } as unknown as Board;
  const spec = cardSpec(card, board);
  assert.match(
    spec,
    /### Tech\n- A check every minute\n\n\*\*Who talks to whom\*\*\n\n```mermaid\nflowchart LR/,
  );
  assert.match(spec, /### Decisions\n\n\*\*How is it sent\?\*\* Own list/);
  assert.match(spec, /\| \| A · Own list ✓ \| B · Service holds it \|/);
  assert.match(spec, /\| Cost \\\| month \| Nothing \| Low \|/);
  assert.match(
    spec,
    /- \[Limits\]\(https:\/\/example.com\/limits\) \(read 2026-11-30\)/,
  );
  // The estimate still reads as before, after the decisions.
  assert.deepEqual(splitEstimate(spec).estimate, {
    low: 40,
    high: 70,
    like: [],
  });
  assert.deepEqual(partsOf(spec).parts, []);
});
