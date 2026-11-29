import assert from "node:assert/strict";
import { test } from "node:test";

import type { CardView, WorkView } from "../src/api/client.ts";
import { messagesIn } from "../src/i18n/messages.ts";
import { LOCALES } from "../src/i18n/locale.ts";
import { TEAM } from "../src/lib/kobolds.ts";
import {
  atWorkLine,
  calmJobs,
  faceSays,
  builtLast,
  exploredLast,
  isLit,
  isWorking,
  lineOf,
  madeLast,
  makerNow,
  makerTag,
  minutesLeft,
  sorterNow,
  sorterTag,
  testerNow,
  testerTag,
} from "../src/lib/meet-view.ts";
import { koboldsLast } from "../src/lib/shell-view.ts";

// The name tags, the sidebar's "Your kobolds" and the panel: what each says
// for each state, who is shown, who is lit, who works or rests.

const en = messagesIn("en");
const START = "2026-11-23T10:00:00Z";
const at = (seconds: number) => Date.parse(START) + seconds * 1000;

test("Tinker's tag says what it makes, about how long and that there is nothing to do", () => {
  assert.equal(
    makerTag({ version: "A", since: START }, at(10), en),
    "Making variant A to try · about 3 min · nothing to do until it's ready",
  );
  assert.equal(
    makerTag({ version: "B", since: START }, at(65), en),
    "Making variant B to try · about 2 min · nothing to do until it's ready",
  );
});

test("the estimate counts down from a typical three minutes and then says a little longer", () => {
  assert.equal(minutesLeft(START, at(0)), 3);
  assert.equal(minutesLeft(START, at(125)), 1);
  assert.equal(minutesLeft(START, at(181)), 0);
  assert.match(
    makerTag({ version: "A", since: START }, at(400), en),
    /a little longer/,
  );
  // Nobody knows when it began: the typical time.
  assert.equal(minutesLeft(null, at(0)), 3);
});

test("Mimic's tag follows its test: waiting, living a day, lived", () => {
  assert.match(
    testerTag({ status: "queued", day: 1, days: 3 }, "Mia", en) ?? "",
    /^Waiting its turn to be Mia/,
  );
  assert.match(
    testerTag({ status: "running", day: 2, days: 3 }, "Mia", en) ?? "",
    /^Living day 2 of 3 as Mia/,
  );
  assert.match(
    testerTag({ status: "done", day: 3, days: 3 }, "Mia", en) ?? "",
    /^Lived 3 days as Mia/,
  );
  assert.match(
    testerTag({ status: "done", day: 1, days: 1 }, "Mia", en) ?? "",
    /^Lived 1 day as Mia ·/,
  );
  // A test that failed did not live its days.
  assert.equal(
    testerTag({ status: "failed", day: 1, days: 3 }, "Mia", en),
    null,
  );
});

test("Sieve's tag counts the signals it sorts, or watches", () => {
  assert.equal(
    sorterTag(3, en),
    "Sorting 3 new signals · nothing to do, pick one below",
  );
  assert.match(sorterTag(1, en), /^Sorting 1 new signal ·/);
  assert.match(sorterTag(0, en), /^Watching for what comes in/);
});

test("the live line of each kobold, and none when it rests", () => {
  assert.equal(
    makerNow({ version: "A", doing: "search" }, en),
    "Version A: Looking for where this happens",
  );
  assert.equal(
    makerNow({ version: "A", doing: null }, en),
    "Version A: at work",
  );
  assert.equal(makerNow(null, en), null);
  assert.equal(testerNow([], en), null);
  assert.equal(testerNow(["Mia"], en), "Living a few days as Mia");
  assert.equal(testerNow(["Mia", "Omar"], en), "Testing with 2 personas");
  assert.equal(sorterNow(0, en), null);
  assert.equal(sorterNow(1, en), "Sorting 1 new signal");
  assert.equal(sorterNow(4, en), "Sorting 4 new signals");
});

test("the row of faces has everybody, Tinker always there, right after Doodle", () => {
  assert.deepEqual(
    TEAM.map((one) => one.id),
    ["support", "explorer", "maker", "builder", "tester", "sorter"],
  );
});

test("a working kobold's calm words name the job, never its steps", () => {
  const jobs = calmJobs(
    {
      support: "Answering a question",
      explorer: "Reading: A map",
      maker: "Version A: at work",
      builder: "Building card #9001: running tests",
      tester: "Living a few days as Mia",
      sorter: "Sorting 3 new signals",
    },
    9001,
    en,
  );
  assert.deepEqual(jobs, {
    support: "Answering a question",
    explorer: "Exploring an idea",
    maker: "Making a prototype",
    builder: "Building #9001",
    tester: "Testing with a persona",
    sorter: "Sorting signals",
  });
  // Without the card's number, Bolt still says what it does.
  assert.equal(calmJobs({ builder: "x" }, null, en).builder, "Building a card");
});

test("the calm status changes only when a job starts or stops", () => {
  const first = calmJobs({ builder: "Building card #9: reading" }, 9, en);
  // Each step of the same job words its live line differently: no change.
  assert.deepEqual(
    calmJobs({ builder: "Building card #9: running tests" }, 9, en),
    first,
  );
  assert.deepEqual(
    calmJobs({ builder: "Building card #9: opening a pull request" }, 9, en),
    first,
  );
  // The job stops, then another starts.
  assert.deepEqual(calmJobs({}, null, en), {});
  assert.notDeepEqual(calmJobs({ builder: "x" }, 10, en), first);
});

test("a face says its name and its job, or that it rests", () => {
  const jobs = calmJobs({ builder: "x" }, 9001, en);
  assert.equal(
    faceSays({ id: "builder", name: "Bolt" }, jobs, en),
    "Bolt · Building #9001",
  );
  assert.equal(
    faceSays({ id: "tester", name: "Mimic" }, jobs, en),
    "Mimic · Resting",
  );
});

test("the line under the faces counts who is at work", () => {
  assert.equal(atWorkLine({}, en), "All resting");
  assert.equal(atWorkLine(calmJobs({ builder: "x" }, 1, en), en), "1 at work");
  assert.equal(
    atWorkLine(calmJobs({ builder: "x", maker: "y" }, 1, en), en),
    "2 at work",
  );
});

test("the kobold you came from is lit, and a kobold with a line works", () => {
  assert.equal(isLit("maker", "maker"), true);
  assert.equal(isLit("maker", "builder"), false);
  assert.equal(isLit(null, "maker"), false);
  const now = { builder: "Building #4" };
  assert.equal(isWorking(now, "builder"), true);
  assert.equal(isWorking(now, "tester"), false);
  assert.deepEqual(lineOf(now, { tester: "Lived 2 days as Mia" }, "builder"), {
    now: "Building #4",
    last: null,
  });
  assert.deepEqual(lineOf(now, { tester: "Lived 2 days as Mia" }, "tester"), {
    now: null,
    last: "Lived 2 days as Mia",
  });
});

const card = (number: number, stage: CardView["stage"]): CardView => ({
  number,
  title: `Card ${String(number)}`,
  stage,
  column: "",
  url: "",
  pullRequest: null,
  closed: false,
  asks: false,
});
const work = (cards: CardView[]) => ({ cards }) as WorkView;

test("what each kobold did last, where the page knows it", () => {
  assert.equal(builtLast(null, en), null);
  assert.equal(builtLast(work([card(3, "doing")]), en), null);
  assert.equal(
    builtLast(work([card(3, "done"), card(7, "review"), card(9, "doing")]), en),
    "Built card #7, “Card 7”",
  );
  assert.equal(exploredLast([], en), null);
  assert.equal(
    exploredLast([{ title: "Bring it back" }], en),
    "Thought through “Bring it back”",
  );
  assert.equal(madeLast([{ things: [] }], en), null);
  assert.equal(
    madeLast(
      [
        {
          things: [
            { id: "t1", kind: "problem", agreed: false, label: "x" },
            { id: "t2", kind: "prototype", agreed: false, label: "Email" },
          ],
        },
      ],
      en,
    ),
    "Made prototype “Email”",
  );
  assert.deepEqual(
    koboldsLast(work([card(2, "done")]), [{ title: "Basket" }], en),
    {
      builder: "Built card #2, “Card 2”",
      explorer: "Thought through “Basket”",
    },
  );
  assert.deepEqual(koboldsLast(null, [], en), {});
});

test("every line is written in all three languages", () => {
  const tags = [
    (m: typeof en) => makerTag({ version: "A", since: START }, at(0), m),
    (m: typeof en) => calmJobs({ builder: "x" }, 5, m).builder ?? "",
    (m: typeof en) => calmJobs({ builder: "x" }, null, m).builder ?? "",
    (m: typeof en) => faceSays({ id: "tester", name: "Mimic" }, {}, m),
    (m: typeof en) => atWorkLine({}, m),
    (m: typeof en) => atWorkLine({ builder: "x" }, m),
    (m: typeof en) =>
      testerTag({ status: "queued", day: 1, days: 2 }, "Mia", m),
    (m: typeof en) =>
      testerTag({ status: "running", day: 1, days: 2 }, "Mia", m),
    (m: typeof en) => testerTag({ status: "done", day: 2, days: 2 }, "Mia", m),
    (m: typeof en) => sorterTag(2, m),
    (m: typeof en) => sorterTag(0, m),
    (m: typeof en) => makerNow({ version: "A", doing: "search" }, m),
    (m: typeof en) => makerNow({ version: "A", doing: null }, m),
    (m: typeof en) => testerNow(["Mia"], m),
    (m: typeof en) => testerNow(["Mia", "Omar"], m),
    (m: typeof en) => sorterNow(2, m),
    (m: typeof en) => builtLast(work([card(1, "done")]), m),
    (m: typeof en) => exploredLast([{ title: "x" }], m),
  ];
  for (const locale of LOCALES) {
    const words = messagesIn(locale);
    for (const say of tags) {
      const line = say(words);
      assert.ok(line, locale);
      // Every name was filled in, and the key itself never shows.
      assert.doesNotMatch(line, /\{\{|^meet\./, `${locale}: ${line}`);
    }
  }
  // Every kobold's calm job, in each language.
  for (const locale of LOCALES) {
    const words = messagesIn(locale);
    const all = Object.fromEntries(TEAM.map((one) => [one.id, "x"]));
    for (const job of Object.values(calmJobs(all, 7, words)))
      assert.doesNotMatch(job, /\{\{|^meet\./, locale);
  }
  // The names and jobs of everybody, in each language.
  for (const locale of LOCALES) {
    const words = messagesIn(locale);
    for (const member of TEAM)
      for (const part of ["roles", "jobs", "where"])
        assert.notEqual(
          words(`meet.${part}.${member.id}` as "meet.roles.maker"),
          `meet.${part}.${member.id}`,
          `${locale} ${part} ${member.id}`,
        );
  }
});
