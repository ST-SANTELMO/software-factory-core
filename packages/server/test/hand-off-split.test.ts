import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { handOffAnswer } from "../src/extensions/explorations/later.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Split it: over the team's limit, the spec writer splits the hand-off into
// smaller parts; handed off split, each part is a card in To do that waits
// for the one before.

type Thing = Board["things"][number];

const SPEC = `Build the basket that waits.\n\n${"A line of the spec. ".repeat(30)}`;
const PARTS = [
  "SPLIT",
  "### Part 1: The basket is kept",
  "The basket stays when people leave.",
  "ESTIMATE: 30-50 minutes; like #12",
  "",
  "### Part 2: Paying from the kept basket",
  "Pay goes on from the kept basket.",
  "ESTIMATE: 40-55 minutes",
].join("\n");

function agreeChoices(store: KobbleStore): void {
  const board = store.board("X-1");
  store.saveBoard("X-1", {
    ...board,
    things: board.things
      .filter((one) => one.kind !== "prototype")
      .map((one): Thing =>
        one.kind === "choice"
          ? { ...one, agreed: true, chosen: one.options[0]?.key ?? null }
          : one,
      ),
  });
}

type Done = { made: string[]; titles: string[]; steps: string[] };

function recording(done: Done): () => Cards {
  let next = 70;
  const cards = {
    create: (title: string, body: string, stage: string) => {
      done.titles.push(title);
      done.made.push(body);
      done.steps.push(`create ${stage}`);
      next += 1;
      return Promise.resolve({
        number: next,
        url: `https://example.com/${String(next)}`,
      });
    },
    dependOn: (number: number, on: number) => {
      done.steps.push(`#${String(number)} waits for #${String(on)}`);
      return Promise.resolve();
    },
    move: (number: number, stage: string) => {
      done.steps.push(`#${String(number)} to ${stage}`);
      return Promise.resolve();
    },
  } as unknown as Cards;
  return () => cards;
}

test("the parts are read after SPLIT, each with its estimate; fewer than two is no split", () => {
  const read = partsOf(`${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`);
  assert.match(read.text, /ESTIMATE: 90-150 minutes$/);
  assert.deepEqual(
    read.parts.map((one) => [one.title, one.spec, one.estimate]),
    [
      [
        "The basket is kept",
        "The basket stays when people leave.",
        { low: 30, high: 50, like: [12] },
      ],
      [
        "Paying from the kept basket",
        "Pay goes on from the kept basket.",
        { low: 40, high: 55, like: [] },
      ],
    ],
  );
  const one = partsOf(
    `${SPEC}\nSPLIT\n### Part 1: Only\nAll.\nESTIMATE: 9-10 minutes`,
  );
  assert.deepEqual(one.parts, []);
  assert.deepEqual(partsOf(SPEC), { text: SPEC, parts: [] });
});

test("kept for later with parts, Split it makes their cards, each waiting for the one before", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const done: Done = { made: [], titles: [], steps: [] };
    const write = () =>
      Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes\n${PARTS}`);
    const kept = await handOff(factory.store, "X-1", recording(done), write, {
      limit: 60,
    });
    assert.deepEqual(kept, {
      later: true,
      estimate: { low: 90, high: 150, like: [] },
      parts: 2,
    });
    assert.match(handOffAnswer(kept, 60), /split into 2 smaller cards/);
    const later = factory.store.get("explorations", "X-1")?.later;
    assert.equal(later?.parts?.length, 2);
    assert.doesNotMatch(later?.spec ?? "", /SPLIT/);

    const split = await handOff(factory.store, "X-1", recording(done), write, {
      limit: 60,
      split: true,
    });
    assert.deepEqual(done.steps, [
      "create backlog",
      "create backlog",
      "#72 waits for #71",
      "#71 to todo",
      "#72 to todo",
    ]);
    assert.equal(split.later, false);
    assert.deepEqual(
      !split.later && split.parts?.map((one) => one.number),
      [71, 72],
    );
    assert.match(done.titles[1] ?? "", /· 2: Paying from the kept basket$/);
    assert.match(done.made[0] ?? "", /\*\*Part 1 of 2\.\*\*/);
    assert.match(done.made[0] ?? "", /about 30–50 minutes of building/);
    assert.match(done.made[0] ?? "", /The whole plan/);
    assert.match(handOffAnswer(split, 60), /#71, #72/);
    const closed = factory.store.get("explorations", "X-1");
    assert.deepEqual(
      { status: closed?.status, work: closed?.work, later: closed?.later },
      { status: "handed-off", work: 71, later: undefined },
    );
  } finally {
    factory.close();
  }
});

test("without parts, Split it is refused", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const done: Done = { made: [], titles: [], steps: [] };
    const write = () => Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes`);
    await handOff(factory.store, "X-1", recording(done), write, { limit: 60 });
    await assert.rejects(
      handOff(factory.store, "X-1", recording(done), write, {
        limit: 60,
        split: true,
      }),
      /no parts to split it into/,
    );
  } finally {
    factory.close();
  }
});
