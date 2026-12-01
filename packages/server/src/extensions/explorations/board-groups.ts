// The topics on a board: a few words the kobold chooses ("Sending the
// reminder"), each thing under one at most. The board draws a group's
// things together in a named area, so a board reads by topic rather than
// along arrows.

import type { Board, Thing } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { thingOf } from "./board-things.ts";

const LONGEST = 40;

// A group's words, checked: a few words, or none (no group).
function groupWords(title: string): string {
  const words = title.trim().replace(/\s+/g, " ");
  if (words.length > LONGEST)
    throw new Refused(
      `A group's title is a few words, at most ${String(LONGEST)} letters.`,
    );
  return words;
}

// A thing under a group, or out of its group when the words are empty.
export function inGroup<T extends Thing>(thing: T, title?: string): T {
  if (title === undefined) return thing;
  const words = groupWords(title);
  const next = { ...thing };
  if (words) next.group = words;
  else delete next.group;
  return next;
}

// Things put under one group (each must be on the board).
export function grouped(
  board: Board,
  title: string,
  ids: string[],
): { board: Board; said: string } {
  for (const id of ids) thingOf(board, id);
  const words = groupWords(title);
  return {
    board: {
      ...board,
      things: board.things.map((one) =>
        ids.includes(one.id) ? inGroup(one, words) : one,
      ),
    },
    said: words
      ? `Grouped ${ids.join(", ")} under “${words}”.`
      : `Took ${ids.join(", ")} out of their group.`,
  };
}
