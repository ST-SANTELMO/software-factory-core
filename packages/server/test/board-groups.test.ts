import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board } from "@software-factory/core";

import { applyAct } from "../src/extensions/explorations/board-acts.ts";

// The topics on a board: the kobold puts things under a few words of its
// choosing, and the board draws them together.

test("things go under a topic the kobold names, and out of it again", () => {
  const board = {
    things: [
      {
        id: "note-1",
        kind: "note",
        agreed: false,
        place: null,
        by: "kobold",
        text: "Two hours before",
      },
    ],
    links: [],
  } as Board;
  const note = applyAct(
    board,
    { act: "note", text: "Weekdays only", group: "When it goes out" },
    "kobold",
  ).board;
  assert.equal(note.things[1]?.group, "When it goes out");
  const both = applyAct(
    note,
    { act: "group", title: "  When  it goes out ", ids: ["note-1"] },
    "kobold",
  );
  assert.equal(both.board.things[0]?.group, "When it goes out");
  assert.match(both.said, /Grouped note-1 under “When it goes out”/);
  const out = applyAct(
    both.board,
    { act: "group", title: "", ids: ["note-2"] },
    "kobold",
  );
  assert.equal("group" in (out.board.things[1] ?? {}), false);
  assert.throws(
    () =>
      applyAct(
        note,
        { act: "group", title: "x".repeat(41), ids: ["note-1"] },
        "kobold",
      ),
    /a few words/,
  );
  assert.throws(
    () =>
      applyAct(note, { act: "group", title: "Later", ids: ["gone"] }, "kobold"),
    /no thing “gone”/,
  );
});

test("only a prototype is agreed: the one the team builds", () => {
  const board = {
    things: [
      {
        id: "note-1",
        kind: "note",
        agreed: false,
        place: null,
        by: "kobold",
        text: "Two hours before",
      },
    ],
    links: [],
  } as Board;
  assert.throws(
    () =>
      applyAct(board, { act: "agree", id: "note-1", agreed: true }, "person"),
    /Only a prototype is agreed/,
  );
});
