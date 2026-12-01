import assert from "node:assert/strict";
import { test } from "node:test";

import { arrangeGroups, FRAME } from "../src/lib/group-layout.ts";

// The board by topic: a group's things packed inside its frame, under its
// title; loose things and groups laid out along the arrows; a box a person
// placed stays where it is, outside any frame.

const box = (id: string, group?: string, place?: { x: number; y: number }) => ({
  id,
  width: 176,
  height: 100,
  ...(group ? { group } : {}),
  ...(place ? { place } : {}),
});

test("a group's things sit inside its frame, under its title", async () => {
  const { places, frames } = await arrangeGroups(
    [
      box("problem"),
      box("note-1", "When it goes out"),
      box("note-2", "When it goes out"),
      box("note-3", "When it goes out"),
      box("note-4", "Who gets it"),
      box("note-5", "When it goes out", { x: 900, y: 900 }),
    ],
    [
      { id: "a", source: "problem", target: "note-1" },
      { id: "b", source: "note-1", target: "note-2" },
      { id: "c", source: "problem", target: "note-4" },
    ],
  );
  assert.deepEqual(
    frames.map((one) => one.title),
    ["When it goes out", "Who gets it"],
  );
  const frame = frames[0];
  assert.ok(frame);
  for (const id of ["note-1", "note-2", "note-3"]) {
    const at = places.get(id);
    assert.ok(at);
    assert.ok(at.x >= frame.x + FRAME.pad - 0.5);
    assert.ok(at.y >= frame.y + FRAME.title - 0.5);
    assert.ok(at.x + 176 <= frame.x + frame.width + 0.5);
    assert.ok(at.y + 100 <= frame.y + frame.height + 0.5);
  }
  // Placed by a person: where they put it, not in the frame.
  assert.deepEqual(places.get("note-5"), { x: 900, y: 900 });
  // The problem comes before the groups its arrows go to.
  assert.ok((places.get("problem")?.x ?? 0) < frame.x);
  assert.equal(places.has(frame.id), false);
});
