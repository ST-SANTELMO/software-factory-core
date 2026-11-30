// Cards in no column on the board, and the builder's moves of them.

import type { BoardCard, Decision } from "./decide.ts";

// The open cards in no column.
function unplacedIn(board: BoardCard[]): Set<number> {
  return new Set(
    board.filter((c) => c.stage === null && !c.closed).map((c) => c.number),
  );
}

// A card in no column goes to Backlog only once it was in none at the read
// before too. A card the factory makes is added to the board first and put
// in its column a moment later (on a board that adds new issues by itself,
// GitHub adds it in between); the board is read card by card, so a move
// decided in that moment would land after the column and undo it: the card
// meant for To do would wait in Backlog.
export function settledMoves(
  decision: Decision,
  board: BoardCard[],
  before: ReadonlySet<number>,
): Decision {
  const now = unplacedIn(board);
  return {
    ...decision,
    moves: decision.moves.filter(
      (move) =>
        move.stage !== "backlog" ||
        !now.has(move.number) ||
        before.has(move.number),
    ),
  };
}

// The cards in no column at the builder's last read, so that its moves of
// them wait for a second read (settledMoves).
export class Unplaced {
  private before = new Set<number>();

  settle(decision: Decision, board: BoardCard[]): Decision {
    const settled = settledMoves(decision, board, this.before);
    this.before = unplacedIn(board);
    return settled;
  }
}
