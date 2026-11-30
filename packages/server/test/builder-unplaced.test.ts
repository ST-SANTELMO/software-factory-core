import assert from "node:assert/strict";
import { test } from "node:test";

import { settledMoves } from "../src/extensions/factory/builder/unplaced.ts";
import {
  type BoardCard,
  decide,
} from "../src/extensions/factory/builder/decide.ts";

function card(number: number, stage: BoardCard["stage"]): BoardCard {
  return {
    number,
    title: `Card ${String(number)}`,
    url: "",
    body: "",
    stage,
    closed: false,
    agreedInText: false,
    waitsFor: [],
    thread: [],
    pullRequest: null,
    awaitsAnswer: false,
    stuck: false,
  };
}

test("a card in no column goes to Backlog only once it was in none at the read before too", () => {
  const now = new Date(0);
  // Just made: on the board, its column not set yet.
  const board = [card(104, null), card(5, "todo")];
  const first = settledMoves(decide(board, new Set(), now), board, new Set());
  assert.deepEqual(first.moves, []);
  // Still in no column at the next read: then it goes to Backlog.
  const second = settledMoves(
    decide(board, new Set(), now),
    board,
    new Set([104]),
  );
  assert.deepEqual(second.moves, [{ number: 104, stage: "backlog" }]);
  // Finished cards still go to Done at once.
  const done = [{ ...card(9, null), closed: true }];
  assert.deepEqual(
    settledMoves(decide(done, new Set(), now), done, new Set()).moves,
    [{ number: 9, stage: "done" }],
  );
});
