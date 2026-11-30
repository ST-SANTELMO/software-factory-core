import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { Cards, CardDetail } from "../src/cards/cards.ts";
import { handOff } from "../src/extensions/explorations/actions.ts";
import { exploreAgain } from "../src/extensions/explorations/later.ts";
import {
  estimateLine,
  overLimit,
  pastBuildsText,
  spanOf,
  splitEstimate,
} from "../src/extensions/explorations/estimate.ts";
import {
  buildMinutes,
  PastBuilds,
} from "../src/extensions/factory/past-builds.ts";
import type { SpecInput } from "../src/extensions/explorations/spec-writer.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// A hand-off's estimate: the spec writer compares the idea with the
// builder's last built cards and ends the spec with an estimate line;
// longer than the team's limit, the idea is kept for later until the team
// says Build now (hand it off again) or explores it further.

type Thing = Board["things"][number];

const SPEC = `Build the basket that waits.\n\n${"A line of the spec. ".repeat(30)}`;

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

function cardsInto(made: string[]): () => Cards {
  const cards = {
    create: (_title: string, body: string) => {
      made.push(body);
      return Promise.resolve({ number: 52, url: "https://example.com/52" });
    },
  } as unknown as Cards;
  return () => cards;
}

const note = (name: string, at: string, more = "") => ({
  author: "factory",
  body: `Words.${more}\n\n<!-- software-factory:${name} -->`,
  at,
});

test("the estimate line is taken off the spec and read", () => {
  const { spec, estimate } = splitEstimate(
    `${SPEC}\n\nESTIMATE: 40-70 minutes; like #63, #66`,
  );
  assert.equal(spec, SPEC.trim());
  assert.deepEqual(estimate, { low: 40, high: 70, like: [63, 66] });
  assert.deepEqual(splitEstimate("ESTIMATE: 90–150 min").estimate, {
    low: 90,
    high: 150,
    like: [],
  });
  assert.deepEqual(splitEstimate(SPEC), { spec: SPEC, estimate: null });
  assert.equal(splitEstimate("ESTIMATE: 70-40 minutes").estimate, null);
});

test("the estimate in words, and when it is over the limit", () => {
  assert.equal(spanOf({ low: 40, high: 70, like: [] }), "40–70 minutes");
  assert.equal(spanOf({ low: 60, high: 120, like: [] }), "1–2 hours");
  assert.equal(
    spanOf({ low: 45, high: 120, like: [] }),
    "45 minutes to 2 hours",
  );
  assert.equal(spanOf({ low: 110, high: 115, like: [] }), "about 2 hours");
  assert.equal(
    estimateLine({ low: 40, high: 70, like: [63] }),
    "**Estimate:** about 40–70 minutes of building (like #63).",
  );
  assert.equal(overLimit({ low: 40, high: 70, like: [] }, 60), true);
  assert.equal(overLimit({ low: 40, high: 60, like: [] }, 60), false);
  assert.equal(overLimit({ low: 40, high: 700, like: [] }, 0), false);
  assert.equal(overLimit(null, 60), false);
  assert.match(pastBuildsText([]), /None yet/);
  assert.equal(
    pastBuildsText([{ number: 3, title: "Tidy", minutes: 25 }]),
    "- #3 “Tidy”: 25 minutes",
  );
});

test("a card's build time counts the builder's stretches at work, not waiting or pauses", () => {
  assert.equal(
    buildMinutes([
      note("started", "2026-11-20T10:00:00Z"),
      // Stuck for a day: waiting for the owner does not count.
      note("blocked", "2026-11-20T10:20:00Z"),
      note("started", "2026-11-21T09:00:00Z"),
      // Claude's usage limit: an hour of waiting left out.
      note(
        "paused",
        "2026-11-21T09:10:00Z",
        "\n\n<!-- software-factory:until 2026-11-21T10:10:00.000Z -->",
      ),
      note("review-ready", "2026-11-21T10:30:00Z"),
      // Later rounds on review comments are not the build.
      note("started", "2026-11-22T09:00:00Z"),
    ]),
    20 + 10 + 20,
  );
  assert.equal(buildMinutes([note("started", "2026-11-20T10:00:00Z")]), null);
  assert.equal(buildMinutes([]), null);
});

test("the last built cards are read once, newest first, and none when the board cannot be read", async () => {
  let shown = 0;
  const comments: Record<number, CardDetail["comments"]> = {
    5: [
      note("started", "2026-11-20T10:00:00Z"),
      note("review-ready", "2026-11-20T10:45:00Z"),
    ],
    7: [
      note("started", "2026-11-22T10:00:00Z"),
      note("review-ready", "2026-11-22T11:30:00Z"),
    ],
    // Built by hand: no notes.
    8: [],
  };
  const cards = {
    list: () =>
      Promise.resolve([
        { number: 5, title: "Five", stage: "done", closed: true },
        { number: 7, title: "Seven", stage: "review", closed: false },
        { number: 8, title: "Eight", stage: "done", closed: true },
        { number: 9, title: "Nine", stage: "todo", closed: false },
      ]),
    show: (number: number) => {
      shown++;
      return Promise.resolve({ comments: comments[number] ?? [] });
    },
  } as unknown as Cards;
  const past = new PastBuilds(() => cards);
  const expected = [
    { number: 7, title: "Seven", minutes: 90 },
    { number: 5, title: "Five", minutes: 45 },
  ];
  assert.deepEqual(await past.list(), expected);
  assert.deepEqual(await past.list(), expected);
  assert.equal(shown, 3);

  const broken = new PastBuilds(() => {
    throw new Error("No board connected.");
  });
  assert.deepEqual(await broken.list(), []);
});

test("a hand-off within the limit goes to To do with its estimate on the card", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const made: string[] = [];
    const inputs: SpecInput[] = [];
    const past = [{ number: 63, title: "Small", minutes: 30 }];
    const handed = await handOff(
      factory.store,
      "X-1",
      cardsInto(made),
      (input) => {
        inputs.push(input);
        return Promise.resolve(`${SPEC}\nESTIMATE: 20-40 minutes; like #63`);
      },
      { past: () => Promise.resolve(past), limit: 60 },
    );
    assert.deepEqual(inputs[0]?.past, past);
    assert.equal(handed.later, false);
    assert.match(made[0] ?? "", /\*\*Estimate:\*\* about 20–40 minutes/);
    assert.doesNotMatch(made[0] ?? "", /ESTIMATE:/);
    assert.equal(
      factory.store.get("explorations", "X-1")?.status,
      "handed-off",
    );
  } finally {
    factory.close();
  }
});

test("over the limit it is kept for later, then built from its spec on Build now", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    const made: string[] = [];
    let written = 0;
    // The page shows "Making the card" only when one is made.
    let cardsMade = 0;
    const onCard = () => {
      cardsMade++;
    };
    const write = () => {
      written++;
      return Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes`);
    };
    const handed = await handOff(factory.store, "X-1", cardsInto(made), write, {
      limit: 60,
      now: new Date("2026-11-29T10:00:00Z"),
      onCard,
    });
    assert.deepEqual(handed, {
      later: true,
      estimate: { low: 90, high: 150, like: [] },
      parts: 0,
    });
    assert.equal(made.length, 0);
    assert.equal(cardsMade, 0);
    const kept = factory.store.get("explorations", "X-1");
    assert.deepEqual(
      {
        status: kept?.status,
        since: kept?.later?.since,
        spec: kept?.later?.spec,
      },
      { status: "later", since: "2026-11-29T10:00:00.000Z", spec: SPEC.trim() },
    );

    // Build now: handed off again, from the spec it has.
    const built = await handOff(factory.store, "X-1", cardsInto(made), write, {
      limit: 60,
      onCard,
    });
    assert.equal(built.later, false);
    assert.equal(written, 1);
    assert.equal(cardsMade, 1);
    assert.match(made[0] ?? "", /about 1\.5–2\.5 hours of building/);
    const done = factory.store.get("explorations", "X-1");
    assert.deepEqual(
      { status: done?.status, later: done?.later },
      { status: "handed-off", later: undefined },
    );
  } finally {
    factory.close();
  }
});

test("Keep exploring opens an idea kept for later again, without its spec", async () => {
  const factory = await explorationsFactory();
  try {
    agreeChoices(factory.store);
    assert.throws(
      () => exploreAgain(factory.store, "X-1"),
      /not kept for later/,
    );
    await handOff(
      factory.store,
      "X-1",
      cardsInto([]),
      () => Promise.resolve(`${SPEC}\nESTIMATE: 90-150 minutes`),
      { limit: 60 },
    );
    const again = exploreAgain(factory.store, "X-1");
    assert.equal(again.status, "exploring");
    assert.equal(again.later, undefined);
  } finally {
    factory.close();
  }
});
