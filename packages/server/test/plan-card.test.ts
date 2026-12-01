import assert from "node:assert/strict";
import { test } from "node:test";

import type { Board, KobbleStore } from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import {
  handOff,
  prototypeToHandOff,
} from "../src/extensions/explorations/actions.ts";
import {
  areasOf,
  cardSpec,
  cardText,
  EMPTY_CARD,
  hasCard,
  lineAct,
  lineWords,
  planGap,
  withEstimate,
  writeLines,
} from "../src/extensions/explorations/card.ts";
import { cardWriter } from "../src/extensions/explorations/hand-off-now.ts";
import { partsOf } from "../src/extensions/explorations/parts.ts";
import { splitEstimate } from "../src/extensions/explorations/estimate.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// The plan card: the kobold writes it while the team talks, each line
// agreed or proposed (with why); what is still open is its agenda; at
// hand-off it is the spec.

const board = {
  things: [
    {
      id: "choice-1",
      kind: "choice",
      agreed: true,
      place: null,
      by: "kobold",
      title: "Which email service?",
      options: [{ key: "A", name: "Resend", difference: "" }],
      chosen: "A",
    },
  ],
  links: [],
} as unknown as Board;

test("an agreed line is the team's; a proposed one says why", () => {
  const card = writeLines(EMPTY_CARD, "tech", [
    { text: "Email via Resend", agreed: true },
    { text: "Key kept on the server", agreed: false, why: "never in the app" },
  ]);
  assert.deepEqual(card.tech, [
    { id: "l-1", text: "Email via Resend", agreed: true },
    {
      id: "l-2",
      text: "Key kept on the server",
      agreed: false,
      why: "never in the app",
    },
  ]);
  assert.throws(() => writeLines(card, "tech", [{ id: "l-9" }]), /no line/);
  // Changed by its id, in place; taken off by its id.
  const changed = writeLines(
    card,
    "tech",
    [{ id: "l-2", agreed: true }],
    ["l-1"],
  );
  assert.deepEqual(changed.tech, [
    { id: "l-2", text: "Key kept on the server", agreed: true },
  ]);
});

test("what is still open: missing, only proposed, or questioned; testing never asks", () => {
  assert.equal(hasCard(EMPTY_CARD), false);
  let card = writeLines(EMPTY_CARD, "product", [
    { text: "A reminder before pickup", agreed: true },
  ]);
  card = writeLines(card, "uiux", [
    { text: "Unsubscribe link in each email", why: "the legal minimum" },
  ]);
  card = writeLines(card, "testing", [{ text: "A test sends one" }]);
  assert.deepEqual(areasOf(card), {
    product: "agreed",
    uiux: "proposed",
    tech: "missing",
  });
  assert.match(
    cardText(card),
    /Still open: UI\/UX \(proposed\), Tech \(missing\)/,
  );
  // The team agrees to the proposal, and questions the product line.
  card = lineAct(card, { act: "agree", lines: ["l-2"] });
  card = lineAct(card, { act: "question", line: "l-1" });
  assert.deepEqual(areasOf(card), {
    product: "proposed",
    uiux: "agreed",
    tech: "missing",
  });
  assert.match(cardText(card), /Questioned by the team: l-1/);
  assert.throws(() => lineAct(card, { act: "question", line: "l-9" }));
  // Saying how a line should change keeps it open, in words for Doodle.
  const change = {
    act: "change",
    line: "l-2",
    words: "Only on weekdays",
  } as const;
  assert.equal(lineAct(card, change).uiux[0]?.questioned, true);
  assert.match(
    lineWords(card, change),
    /About “Unsubscribe link in each email” in the plan: Only on weekdays/,
  );
});

test("at hand-off the card is the spec, as the kobold wrote it", () => {
  let card = writeLines(EMPTY_CARD, "tech", [
    { text: "Email via Resend", why: "the cheapest" },
  ]);
  card = writeLines(card, "product", [
    { text: "Two hours before", agreed: true },
  ]);
  card = withEstimate(card, { low: 40, high: 70, like: [63] });
  const spec = cardSpec(card);
  assert.match(spec, /### Product\n- Two hours before/);
  assert.match(spec, /### UI\/UX\n- _Proposed:_ the builder decides\./);
  assert.match(
    spec,
    /### Tech\n- _Proposed:_ Email via Resend \(the cheapest\)/,
  );
  assert.doesNotMatch(spec, /### Testing/);
  // The estimate line reads as the spec writer's did.
  assert.deepEqual(splitEstimate(spec).estimate, {
    low: 40,
    high: 70,
    like: [63],
  });
});

test("over the limit, the parts go with the card as the spec writer's did", () => {
  const part = (title: string) => ({
    title,
    spec: `Builds ${title}.`,
    estimate: { low: 20, high: 40, like: [] },
  });
  assert.throws(
    () =>
      withEstimate(EMPTY_CARD, { low: 90, high: 150, like: [] }, [part("x")]),
    /two parts or more/,
  );
  const card = withEstimate(
    writeLines(EMPTY_CARD, "product", [{ text: "Reminders" }]),
    { low: 90, high: 150, like: [] },
    [part("Email first"), part("Then the setting")],
  );
  const { parts } = partsOf(cardSpec(card));
  assert.deepEqual(
    parts.map((one) => one.title),
    ["Email first", "Then the setting"],
  );
});

function cardsInto(made: string[]): () => Cards {
  const cards = {
    create: (_title: string, body: string) => {
      made.push(body);
      return Promise.resolve({ number: 52, url: "https://example.com/52" });
    },
  } as unknown as Cards;
  return () => cards;
}

function agreeAll(store: KobbleStore): void {
  const now = store.board("X-1");
  store.saveBoard("X-1", {
    ...now,
    things: now.things
      .filter((one) => one.kind !== "prototype")
      .map((one) => ({ ...one, agreed: true })),
  });
}

test("the hand-off reads the card the kobold wrote", async () => {
  const factory = await explorationsFactory();
  try {
    agreeAll(factory.store);
    let card = writeLines(EMPTY_CARD, "product", [
      { text: "Pay before the basket waits", agreed: true },
    ]);
    card = writeLines(card, "uiux", [{ text: "A Pay button on the basket" }]);
    card = writeLines(card, "tech", [{ text: "The shop's own payments" }]);
    factory.store.saveCard("X-1", card);
    const made: string[] = [];
    await handOff(
      factory.store,
      "X-1",
      cardsInto(made),
      cardWriter(factory.store, "X-1", () => Promise.resolve(null)),
    );
    assert.match(made[0] ?? "", /### Product\n- Pay before the basket waits/);
  } finally {
    factory.close();
  }
});

test("without a prototype, the plan needs Product, UI/UX and Tech and nothing questioned; with no plan, a picked option", () => {
  const plain = {
    things: [{ ...board.things[0], chosen: null }],
    links: [],
  } as unknown as Board;
  assert.throws(() => prototypeToHandOff(plain), /Nothing is decided yet/);
  assert.equal(prototypeToHandOff(board), undefined);
  assert.throws(
    () => prototypeToHandOff(board, [], "missing"),
    /still needs Product, UI\/UX and Tech/,
  );
  assert.throws(
    () => prototypeToHandOff(board, [], "questioned"),
    /has not answered/,
  );
  assert.equal(prototypeToHandOff(plain, [], null), undefined);
  // The plan's gaps, as the hand-off reads them.
  let card = writeLines(EMPTY_CARD, "product", [{ text: "Reminders" }]);
  assert.equal(planGap(null), "empty");
  assert.equal(planGap(card), "missing");
  card = writeLines(card, "uiux", [{ text: "A switch" }]);
  card = writeLines(card, "tech", [{ text: "A daily check" }]);
  assert.equal(planGap(card), null);
  assert.equal(
    planGap(lineAct(card, { act: "question", line: "l-1" })),
    "questioned",
  );
});
