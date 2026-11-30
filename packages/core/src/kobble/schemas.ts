// Kobble's records as files: the signals that came in from the live app, the
// explorations they lead to, and the personas they come from. Each record is
// one file in the product's repository (store.ts), so the team shares them
// through git like the code.

import { z } from "zod";

import { PERSONA_COLORS, PERSONA_HATS } from "./face.ts";
import { reproSchema } from "./repro.ts";

// An id that is also a file or folder name: letters, digits and dashes.
const fileId = z
  .string()
  .regex(
    /^[A-Za-z0-9][A-Za-z0-9-]*$/,
    "only letters, digits and dashes, starting with a letter or digit",
  );
const text = z.string().trim().min(1);
const time = z.iso.datetime({ offset: true });

// From the live app: bug, request or feedback. From a test (a persona
// living a few days in the app before launch): bug, idea or question (an
// open question).
export const SIGNAL_TYPES = [
  "bug",
  "request",
  "feedback",
  "idea",
  "question",
] as const;
// Where a signal came from: the app's own "Report a bug" and "Suggest
// something" (app), how people use it, such as the assistant hitting
// something it cannot do (usage), machine errors and failed automations
// (errors), a persona test (test), or a post on the public feedback board
// (feedback).
export const SIGNAL_SOURCES = [
  "app",
  "usage",
  "errors",
  "test",
  "feedback",
] as const;
export const SIGNAL_STATUSES = [
  "new",
  "explored",
  "fixed",
  "dismissed",
] as const;

// Work that already exists for what a signal says, as the check found it:
// an exploration, or work in the factory.
const alreadySchema = z.strictObject({
  kind: z.enum(["exploration", "work"]),
  id: text,
  title: text,
});

const stepOfSchema = z.strictObject({
  test: fileId,
  number: z.number().int().positive(),
  did: text,
});

export const kobbleSignalSchema = z.strictObject({
  id: fileId.regex(/^S-\d{4,}$/, "a signal's id is S- and four digits"),
  type: z.enum(SIGNAL_TYPES),
  source: z.enum(SIGNAL_SOURCES),
  // The live event it came from, so the same event never comes in twice;
  // none for a persona test.
  sourceId: text.nullable(),
  // The anonymous customer id, when known.
  customer: text.nullable(),
  persona: fileId.nullable(),
  at: time,
  text,
  status: z.enum(SIGNAL_STATUSES),
  // Where it happened, for a signal from a test: the test, the moment's
  // number (from 1, over all its days) and what the persona did there.
  step: stepOfSchema.optional(),
  // How the test came to it, for a bug from a test (repro.ts).
  repro: reproSchema.optional(),
  // The exploration or factory item it went to.
  to: text.nullable(),
  already: alreadySchema.nullable(),
  // Why the kobold matched the persona (a signal from the feedback board).
  why: text.optional(),
});

// later: agreed and its spec written, but the builder would need longer
// than the team wants to wait for now; it is sent to the builder when the
// team says so (Build now), or explored further.
export const EXPLORATION_STATUSES = [
  "waiting",
  "exploring",
  "later",
  "handed-off",
  "dropped",
] as const;

// How long the builder will likely need for a card, in minutes (from the
// shortest to the longest it may take), and the past cards it was compared
// with.
export const estimateSchema = z.strictObject({
  low: z.number().int().positive(),
  high: z.number().int().positive(),
  like: z.array(z.number().int().positive()),
});

// A part of a hand-off too big for one card: its title, what it builds,
// and how long the builder will likely need for it.
export const handOffPartSchema = z.strictObject({
  title: text,
  spec: z.string().min(1),
  estimate: estimateSchema,
});

// What an exploration heard: its own copy of each signal's words, so the
// exploration reads the same on a teammate's computer, where the signal
// files are not (they stay on the computer that read the live app).
const heardSchema = z.strictObject({
  id: fileId,
  type: z.enum(SIGNAL_TYPES),
  source: z.enum(SIGNAL_SOURCES),
  persona: fileId.nullable(),
  at: time,
  text,
  // How to reproduce it, for a bug from a test (repro.ts).
  repro: reproSchema.optional(),
});

export const explorationSchema = z.strictObject({
  id: fileId.regex(/^X-\d+$/, "an exploration's id is X- and a number"),
  title: text,
  status: z.enum(EXPLORATION_STATUSES),
  personas: z.array(fileId),
  signals: z.array(fileId),
  heard: z.array(heardSchema),
  problem: z.string(),
  created: time,
  // The GitHub issue it was handed off as.
  work: z.number().int().positive().nullable(),
  // The board's issue it started from (an idea in the board's Backlog);
  // handing off fills in that issue instead of making a new one.
  issue: z.number().int().positive().nullable().optional(),
  // Kept for later (status "later"): the spec written at hand-off, its
  // estimate, what was agreed on the board then, and since when it waits;
  // and the smaller parts the spec writer split it into, each a card that
  // waits for the one before (Split it).
  later: z
    .strictObject({
      spec: z.string().min(1),
      estimate: estimateSchema,
      agreed: z.string(),
      since: time,
      parts: z.array(handOffPartSchema).optional(),
    })
    .optional(),
});

// A prototype's branch: proto/X-<n>-<key>, the key in small letters.
export const PROTOTYPE_BRANCH = /^proto\/X-\d+-[a-z]+\d*$/;

// The canvas of an exploration (board.json beside it): things joined by
// arrows, laid out left to right along them. Kinds of things: the problem
// (from the exploration itself) and what we heard (its signals), notes, a
// choice (a question and its options, one of which may be chosen), a
// prototype of an option, a diagram (Mermaid, in plain words) and what a
// person puts on it themselves: a picture, any other file, a link (with its
// preview), a
// sketch (a drawing card) and the marks drawn on a card (a sketch or any
// other). Each is a sketch until agreed; a place a person dragged it to is
// kept, the others are laid out on the page. What a person put there, the
// kobold may move, never change or remove.
const optionKey = z
  .string()
  .regex(/^[A-Z]$/, "an option is one capital letter");
// A prototype is named after its option; a second choice's option of the
// same letter gets a number (A2).
const prototypeKey = z
  .string()
  .regex(/^[A-Z]\d*$/, "a prototype is its option's letter, maybe a number");
// A picture's file, in the exploration's pictures/ folder.
const pictureFile = z.string().regex(/^[\w-]+\.(png|jpe?g|gif|webp)$/);
// Any other file a person put on the board, in the exploration's files/
// folder: its name keeps the file's own ending (pdf, md, xlsx …).
export const BOARD_FILE_NAME = /^[\w-]+(\.[a-z0-9]{1,10})?$/;
const thingId = z
  .string()
  .regex(/^[a-z][a-z0-9-]*$/, "small letters, digits and dashes");

const common = {
  id: thingId,
  agreed: z.boolean(),
  place: z.strictObject({ x: z.number(), y: z.number() }).nullable(),
  // Who put it there: the kobold or a person.
  by: z.enum(["kobold", "person"]),
  // What a person put there, once the kobold has acted on it.
  taken: z.boolean().optional(),
};

const optionSchema = z.strictObject({
  key: optionKey,
  name: text,
  difference: z.string(),
});

// A point a choice's options are compared on (what it costs, how much work
// it is, where the data lives): a row of the choice's table, with each
// option's cell by its letter.
const pointSchema = z.strictObject({
  label: text,
  cells: z.record(optionKey, z.string()),
});

export const thingSchema = z.discriminatedUnion("kind", [
  z.strictObject({ ...common, kind: z.literal("problem") }),
  z.strictObject({ ...common, kind: z.literal("heard") }),
  z.strictObject({ ...common, kind: z.literal("note"), text }),
  z.strictObject({
    ...common,
    kind: z.literal("choice"),
    title: text,
    options: z.array(optionSchema),
    // The trade-offs, side by side: a row per point, a cell per option.
    points: z.array(pointSchema).max(6).optional(),
    chosen: optionKey.nullable(),
    // The option the kobold recommends, when it does.
    recommended: optionKey.optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("prototype"),
    key: prototypeKey,
    name: text,
    difference: z.string(),
    branch: z
      .string()
      .regex(PROTOTYPE_BRANCH, "a prototype's branch is proto/X-<n>-<key>"),
    // Its persona tests, the last one last.
    tests: z.array(fileId),
    // The kobold's last words when it made it: what it changed, and every
    // library it added or piece it copied, so the build checks them.
    said: z.string().optional(),
    // Its variants (a choice's options, and other ways), all made in this
    // one copy; which one shows is chosen outside the app, by the page
    // address (?variant=<key>). Without them, it is one way only.
    variants: z.array(optionSchema).optional(),
    // The variant shown on the board, and the one agreed with it.
    variant: optionKey.optional(),
    // The states each variant can be shown in (empty, loading, a problem
    // …), chosen outside the app by its address (?state=<name>), as the
    // maker said.
    states: z.array(z.string().min(1).max(30)).max(8).optional(),
    // Where it opens: the page the change is on, as the maker said
    // (a path, "/fuel/planner", or a page of the app, "#build").
    opens: z
      .string()
      .regex(/^[/#?][^\s]*$/, "a page of the app: /path or #page")
      .optional(),
    // Being made when last saved: when no maker is on it now, the factory
    // closed before it was done.
    making: z.boolean().optional(),
    // The start of the project's prototypes was worked out while this one was
    // made: it carries Tinker's line about it, once.
    startSetUp: z.boolean().optional(),
    // What the team asked to change on it, in order: the handoff says it.
    changes: z.array(z.string()).optional(),
  }),
  z.strictObject({
    ...common,
    kind: z.literal("diagram"),
    title: text,
    diagram: text,
  }),
  z.strictObject({
    ...common,
    kind: z.literal("picture"),
    title: text,
    image: pictureFile,
  }),
  // Any other file a person put there (a PDF, a text, a spreadsheet, a
  // recording …): its own name, its type and size, and its file.
  z.strictObject({
    ...common,
    kind: z.literal("file"),
    title: text,
    file: z.string().regex(BOARD_FILE_NAME),
    type: z.string().max(200),
    size: z.number().int().nonnegative(),
  }),
  // A web address a person put there, with what its page shares: the
  // title, the site's name and the preview picture and small icon (none
  // when the page shares none, or could not be read).
  z.strictObject({
    ...common,
    kind: z.literal("link"),
    url: z.url({ protocol: /^https?$/ }),
    title: text,
    site: text,
    preview: pictureFile.optional(),
    icon: pictureFile.optional(),
  }),
  // A card a person draws on. Its drawings are the marks on it; its image is
  // the card as last drawn, for the kobold to see.
  z.strictObject({
    ...common,
    kind: z.literal("sketch"),
    image: pictureFile.optional(),
  }),
  // A pen stroke on a card, its points from the card's corner. Its image is
  // the card's marks as last drawn, for the kobold to see.
  z.strictObject({
    ...common,
    kind: z.literal("mark"),
    on: thingId,
    points: z
      .array(z.tuple([z.number(), z.number()]))
      .min(1)
      .max(1500),
    image: pictureFile.optional(),
  }),
]);

export const linkSchema = z.strictObject({
  id: thingId,
  from: thingId,
  to: thingId,
  label: z.string(),
});

export const boardSchema = z.strictObject({
  things: z.array(thingSchema),
  links: z.array(linkSchema),
});

export const PERSONA_ORIGINS = ["developer", "usage"] as const;

// A made-up person who stands for some of the app's customers.
export const kobblePersonaSchema = z.strictObject({
  id: fileId.regex(/^[a-z0-9-]+$/, "a persona's id is in small letters"),
  name: text,
  place: z.string(),
  about: z.string(),
  // Added by a person on the team, or found in how the app is used.
  origin: z.enum(PERSONA_ORIGINS),
  // The anonymous customer ids it stands for.
  customers: z.array(text),
  // The made-up world's situation it lives in (kobble/situations.ts): its
  // tests and its prototypes start the world from there.
  situation: fileId.optional(),
  // Its kobold's hat and colour; worked out from the id when not given
  // (face.ts).
  face: z
    .strictObject({
      hat: z.enum(PERSONA_HATS),
      color: z.enum(PERSONA_COLORS),
    })
    .optional(),
});

export const TEST_STATUSES = ["queued", "running", "done", "failed"] as const;

// One moment of a test, from the persona's diary: on which day and at what
// time of their day, what they did, what they expected, whether that
// happened, what they said in their own words, and the picture of the
// screen then (a file in the test's folder).
export const testStepSchema = z.strictObject({
  day: z.number().int().positive().default(1),
  time: z.string().nullable().optional(),
  did: text,
  expected: text,
  asExpected: z.boolean(),
  note: z.string().optional(),
  shot: z.string().nullable().optional(),
});

// A day of a test: what kind of day it is ("Monday evening", "An ordinary
// Tuesday") and what happens to the persona in it, in plain words, never
// which buttons to press.
export const testDaySchema = z.strictObject({
  title: z.string(),
  situations: z.array(text).min(1),
});

// A test: a persona lives a few days in the app, following a story written
// for this test (who they are, how they work without the app, what they
// bring), on this computer only (never the live app); what surprised them
// becomes signals.
export const personaTestSchema = z.preprocess(
  fromOneTask,
  z.strictObject({
    id: fileId.regex(/^T-\d{4,}$/, "a test's id is T- and four digits"),
    persona: fileId,
    title: text,
    story: z.string(),
    days: z.array(testDaySchema).min(1),
    // What it ran on: the app as it is now (main), or a prototype's branch.
    on: z.union([z.literal("main"), z.string().regex(PROTOTYPE_BRANCH)]),
    // The product (app) it tried, when the factory has more than one; none
    // for the first product with a web address.
    product: fileId.nullable().optional(),
    // The language and time zone the persona's browser uses (it-IT,
    // Europe/Rome); the browser's own when not given.
    locale: z.string().nullable().optional(),
    timeZone: z.string().nullable().optional(),
    status: z.enum(TEST_STATUSES),
    started: time.nullable(),
    ended: time.nullable(),
    steps: z.array(testStepSchema),
    // While it runs: the moment the persona is on, in their words ("Step
    // 3: choosing a delivery slot").
    doing: z.string().nullable().optional(),
    signals: z.array(fileId),
    // Why it failed, in plain words.
    problem: z.string().nullable(),
    // The day the persona got stuck on and could not go on, as the person
    // would; the days after it were not lived.
    stuck: z.number().int().positive().nullable().optional(),
    // What the browser reported as errors, day by day (its console).
    errors: z
      .array(z.strictObject({ day: z.number().int().positive(), text }))
      .optional(),
  }),
);

// A test written before tests had days (a mission: one task) reads as a
// test of one day with that task as its only situation.
function fromOneTask(value: unknown): unknown {
  if (typeof value !== "object" || value === null || !("task" in value))
    return value;
  const { task, ...rest } = value as Record<string, unknown>;
  return {
    title: task,
    story: "",
    days: [{ title: "", situations: [task] }],
    ...rest,
  };
}

// When the live app was last read, and where to go on from next time.
export const syncStateSchema = z.strictObject({
  last: time.nullable(),
  cursor: z.string().nullable(),
});

export type KobbleSignal = z.infer<typeof kobbleSignalSchema>;
export type Exploration = z.infer<typeof explorationSchema>;
export type Estimate = z.infer<typeof estimateSchema>;
export type Heard = z.infer<typeof heardSchema>;
export type KobblePersona = z.infer<typeof kobblePersonaSchema>;
export type SyncState = z.infer<typeof syncStateSchema>;
export type Already = z.infer<typeof alreadySchema>;
export type PersonaTest = z.infer<typeof personaTestSchema>;
export type TestStep = z.infer<typeof testStepSchema>;
export type TestDay = z.infer<typeof testDaySchema>;
export type SignalStep = z.infer<typeof stepOfSchema>;
export type Board = z.infer<typeof boardSchema>;
export type Thing = z.infer<typeof thingSchema>;
export type BoardLink = z.infer<typeof linkSchema>;
