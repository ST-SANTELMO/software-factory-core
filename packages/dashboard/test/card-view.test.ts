import assert from "node:assert/strict";
import { test } from "node:test";

import { LOCALES } from "../src/i18n/locale.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import {
  noteLine,
  openAsk,
  type Place,
  type Said,
  statusOf,
} from "../src/extensions/factory/card-view.ts";

// A card's panel: the one status line for each place a card can be, each
// builder note as one short line, and the question that waits for the owner.

const en = messagesIn("en");
let minute = 0;
const factory = (note: string, text = "…"): Said => ({
  by: "factory",
  author: "kobble",
  note,
  text,
  at: `2026-11-26T10:${String(minute++).padStart(2, "0")}:00Z`,
});
const person = (text = "Go with A"): Said => ({
  by: "person",
  author: "Mia",
  note: null,
  text,
  at: `2026-11-26T10:${String(minute++).padStart(2, "0")}:00Z`,
});
const line = (
  said: Said[],
  place: Place | null = null,
  extra: { building?: boolean; planned?: boolean } = {},
) =>
  statusOf(
    {
      place,
      building: extra.building ?? false,
      planned: extra.planned ?? false,
      said,
    },
    en,
  );

test("a card being built says which session of three it is in", () => {
  assert.deepEqual(line([factory("started")], "building", { building: true }), {
    words: "Building, session 1 of 3",
    where: "building",
  });
  const second = [factory("started"), factory("progress")];
  assert.equal(line(second, "building").words, "Building, session 2 of 3");
  const third = [...second, factory("progress")];
  assert.equal(line(third, "building").words, "Building, session 3 of 3");
  // A start again (after a question) counts from session 1.
  const again = [...third, factory("blocked"), person(), factory("started")];
  assert.equal(line(again, "building").words, "Building, session 1 of 3");
  // Never past the last session.
  const long = [
    factory("started"),
    ...Array.from({ length: 5 }, () => factory("progress")),
  ];
  assert.equal(line(long, "building").words, "Building, session 3 of 3");
});

test("a card the builder asks about says it waits for the owner", () => {
  assert.deepEqual(line([factory("started"), factory("question")], "todo"), {
    words: "Waiting for your answer",
    where: "asking",
  });
  assert.equal(
    line([factory("blocked")], null).words,
    "Stopped, waiting for you",
  );
  assert.equal(
    line([factory("out-of-sessions")], null).words,
    "Not finished: continue to give it more time",
  );
});

test("an open question comes before the column the card is in", () => {
  const asked = [factory("started"), factory("question")];
  assert.equal(line(asked, "building").where, "asking");
  assert.equal(
    line(asked, "building", { building: true }).words,
    "Waiting for your answer",
  );
  // Answered: the builder takes it again.
  assert.equal(
    line([...asked, person()], "building").words,
    "Building, session 1 of 3",
  );
});

test("an answered question puts the card back in To do", () => {
  for (const note of ["question", "blocked", "failed", "out-of-sessions"])
    assert.deepEqual(line([factory(note), person()], "todo"), {
      words: "Back in To do: the builder picks it up",
      where: "other",
    });
});

test("a built card is ready for review, and a merged one is done", () => {
  assert.deepEqual(line([factory("review-ready")], "review"), {
    words: "Ready for your review",
    where: "review",
  });
  assert.equal(
    line([factory("review-ready"), factory("fixed")], "review").words,
    "Review comments answered",
  );
  assert.deepEqual(line([factory("review-ready")], "done"), {
    words: "Done",
    where: "done",
  });
  // Back in the builder's hands after a review comment: building wins.
  assert.equal(
    line([factory("review-ready"), person("Fix this")], "building").where,
    "building",
  );
});

test("the other places a card can be have their own words", () => {
  assert.equal(line([factory("failed")], null).words, "Could not finish");
  assert.equal(
    line([factory("checks-failed")], null).words,
    "Built, but some checks still fail",
  );
  assert.equal(line([factory("plan-agreed")], null).words, "Ready to build");
  assert.equal(
    line([factory("moved-back")], null).words,
    "Moved back to planning",
  );
  assert.equal(
    line([factory("paused")], "building", {}).words,
    "Building, session 1 of 3",
  );
  assert.equal(
    line([factory("paused")], "todo").words,
    "Paused, it carries on by itself",
  );
  assert.equal(
    line([factory("by-hand")], "todo").words,
    "Someone works on it by hand",
  );
  assert.equal(line([], "todo").words, "In To do, the builder picks it up");
  assert.equal(line([], "review").words, "Ready for your review");
  assert.equal(line([], null, { planned: true }).words, "Planned");
  assert.equal(line([], null).words, "Not planned yet");
});

test("each builder note is one short line that never repeats its text", () => {
  const said = [
    factory("started"),
    factory("progress", "Session report: I added the layer."),
    factory("progress", "Session report: I fixed the tests."),
    factory("question", "One question before I go on: …"),
    person(),
    factory("review-ready", "Built, and every check passes: … is ready"),
    factory("checks-failed", "…"),
    factory("fixed", "…"),
    factory("something-new", "…"),
  ];
  assert.deepEqual(
    said.map((_, at) => noteLine(said, at, en)),
    [
      "Started building",
      "Session 1 of 3 done",
      "Session 2 of 3 done",
      "Asked you a question",
      "",
      "Checks passed",
      "Some checks still fail",
      "Answered the review",
      "Update",
    ],
  );
});

test("the question that waits is the factory's last word, unanswered", () => {
  const asked = factory("question", "Which riders?");
  assert.equal(openAsk([factory("started"), asked]), asked);
  assert.equal(openAsk([asked, person()]), null);
  assert.equal(openAsk([asked, factory("started")]), null);
  assert.equal(openAsk([factory("progress")]), null);
  assert.equal(openAsk([]), null);
  const stopped = factory("blocked", "Stuck on the map key");
  assert.equal(openAsk([stopped]), stopped);
});

// What a card with this note (and maybe an answer after it) says.
function saidFor(note: string | null): Said[] {
  if (note === null) return [];
  if (note === "question+answer") return [factory("question"), person()];
  return [factory(note)];
}

test("every status line and note line is written in all three languages", () => {
  const places: (Place | null)[] = ["todo", "building", "review", "done", null];
  const notes = [
    null,
    "question+answer",
    "question",
    "plan-agreed",
    "blocked",
    "failed",
    "started",
    "progress",
    "moved-back",
    "review-ready",
    "fixed",
    "checks-failed",
    "out-of-sessions",
    "paused",
    "replied",
    "did-it-work",
    "by-hand",
    "unknown",
  ];
  const wordsOf = (words: typeof en) =>
    places.flatMap((place) =>
      notes.flatMap((note) => {
        const said = saidFor(note);
        const card = { place, building: false, planned: true, said };
        return [
          statusOf(card, words).words,
          ...(said.length === 1 ? [noteLine(said, 0, words)] : []),
        ];
      }),
    );
  for (const locale of LOCALES)
    for (const text of wordsOf(messagesIn(locale)))
      assert.doesNotMatch(text, /\{\{|^factory\./, `${locale}: ${text}`);
});
