import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, Thing } from "@software-factory/core";

import { thingSchema } from "../../core/src/kobble/schemas.ts";
import { applyAct } from "../src/extensions/explorations/board-acts.ts";
import { boardText } from "../src/extensions/explorations/board-things.ts";
import { answerWords } from "../src/extensions/explorations/choice-modes.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A choice answered in its own way: several ticked, each option's scope,
// the options in order, or a number on a scale; with the part of the plan
// it decides and the pages its facts came from.

const empty = { things: [], links: [] } as unknown as Board;
type Choice = Extract<Thing, { kind: "choice" }>;

const OPTIONS = [
  { name: "Order number", difference: "" },
  { name: "Pickup time", difference: "" },
  { name: "Cancel link", difference: "" },
];

function choiceOn(board: Board): Choice {
  const thing = board.things.find((one) => one.kind === "choice");
  assert.ok(thing?.kind === "choice");
  return thing;
}

function added(mode: string, more: Record<string, unknown> = {}): Board {
  return applyAct(
    empty,
    {
      act: "choice",
      title: "What goes in the reminder?",
      options: OPTIONS,
      mode,
      area: "uiux",
      ...more,
    },
    "kobold",
  ).board;
}

const answer = (board: Board, given: Record<string, unknown>) =>
  applyAct(board, { act: "answer", id: "choice-1", ...given }, "person").board;

test("several: the options ticked, each once, in letter order", () => {
  const board = answer(added("several"), { picked: ["c", "A", "C"] });
  const choice = choiceOn(board);
  assert.deepEqual(choice.picked, ["A", "C"]);
  assert.equal(choice.area, "uiux");
  assert.ok(thingSchema.safeParse(choice).success);
  assert.equal(answerWords(choice), "ticked A (Order number), C (Cancel link)");
  assert.throws(() => answer(board, { picked: ["D"] }), /no option D/);
  // An answer of another way is refused, saying how it is answered.
  assert.throws(() => answer(board, { value: 3 }), /answered several/);
});

test("scope: each option now, later or not, one at a time", () => {
  let board = answer(added("scope"), { scope: { A: "now" } });
  board = answer(board, { scope: { B: "later", C: "not" } });
  assert.equal(
    answerWords(choiceOn(board)),
    "now: A (Order number); later: B (Pickup time); not: C (Cancel link)",
  );
  assert.throws(() => answer(board, { scope: { A: "soon" } }), /now, later/);
});

test("order: every option, once", () => {
  const board = answer(added("order"), { order: ["B", "A", "C"] });
  assert.deepEqual(choiceOn(board).order, ["B", "A", "C"]);
  assert.throws(() => answer(board, { order: ["A", "B"] }), /every option/);
});

test("amount: a number on its scale, with what a few values mean", () => {
  assert.throws(() => added("amount"), /needs its amount/);
  const board = added("amount", {
    options: [],
    amount: {
      min: 1,
      max: 24,
      step: 1,
      unit: "hours",
      marks: [{ at: 2, says: "most still read it" }],
    },
  });
  assert.equal(choiceOn(board).amount?.value, null);
  const picked = answer(board, { value: 2 });
  assert.equal(answerWords(choiceOn(picked)), "2 hours");
  assert.throws(() => answer(board, { value: 30 }), /between 1 and 24/);
  const text = boardText(
    {
      id: "X-1",
      title: "T",
      status: "exploring",
      problem: "p",
      heard: [],
    } as never,
    picked,
  );
  assert.match(text, /\(area uiux, answered: amount\)/);
  assert.match(text, /Scale 1–24 hours by 1; 2: most still read it/);
  assert.match(text, /The team's answer: 2 hours/);
});

test("sources carry the day they were read; changing how it is answered clears the answer", () => {
  let board = added("several", {
    sources: [{ url: "https://example.com/pricing", title: "Pricing" }],
  });
  const [read] = choiceOn(board).sources ?? [];
  assert.ok(read);
  assert.equal(read.title, "Pricing");
  assert.match(read.checked, /^\d{4}-\d{2}-\d{2}$/);
  assert.throws(
    () => added("several", { sources: [{ url: "file:///x", title: "x" }] }),
    /not a web address/,
  );
  board = answer(board, { picked: ["A"] });
  board = applyAct(
    board,
    { act: "change", id: "choice-1", mode: "scope" },
    "kobold",
  ).board;
  assert.equal(choiceOn(board).picked, undefined);
  assert.equal(choiceOn(board).mode, "scope");
});

test("a person answers on the board and agrees to card lines; the page shows the card", async () => {
  const factory = await explorationsFactory();
  try {
    const { board, said } = applyAct(
      factory.store.board("X-1"),
      {
        act: "choice",
        title: "What goes in?",
        options: OPTIONS,
        mode: "several",
      },
      "kobold",
    );
    factory.store.saveBoard("X-1", board);
    const id = /Added (\S+)\./.exec(said)?.[1] ?? "";
    const answered = await factory.press("/board", {
      id: "X-1",
      do: { act: "answer", id, picked: ["B"] },
    });
    assert.equal(answered.status, 200);
    factory.store.saveCard("X-1", {
      product: [{ id: "l-1", text: "Reminders", agreed: false, why: "w" }],
      uiux: [],
      tech: [],
      testing: [],
    });
    const agreed = await factory.press("/card", {
      id: "X-1",
      do: { act: "agree", lines: ["l-1"] },
    });
    assert.equal(agreed.status, 200);
    const page = await factory.page("X-1");
    assert.deepEqual(page.card?.product, [
      { id: "l-1", text: "Reminders", agreed: true, from: "talk" },
    ]);
    const refused = await factory.press("/card", {
      id: "X-1",
      do: { act: "agree", lines: [] },
    });
    assert.notEqual(refused.status, 200);
  } finally {
    factory.close();
  }
});
