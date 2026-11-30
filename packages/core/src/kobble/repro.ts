// A reproduction: how a persona test came to a bug, kept as data so that it
// can be read, shown and used again (a card's "How to reproduce", a replay
// in a real browser, a check that the fix holds). Every moment of the test
// up to the bug's, each with what the persona did in the browser (the
// Playwright code that ran, with the exact values typed), what the app
// answered when a request failed, and what the browser reported as errors.
// docs/reference/features/testing.md (A bug's reproduction) describes the
// format.

import { z } from "zod";

const text = z.string().trim().min(1);
const count = z.number().int().positive();

// What a request answered that failed (status 400 or more): the reply's
// first part, as the app sent it.
const BODY_MOST = 2000;

const reproActionSchema = z.strictObject({
  // The browser tool the persona used (browser_click, browser_type …).
  tool: text,
  // The Playwright code it ran, with the values typed; none for a tool that
  // only looks (a snapshot, a screenshot).
  code: z.string().nullable(),
  // The page's address after it.
  page: z.string().nullable(),
  // The browser's own error, when the action could not be done.
  failed: z.string().nullable(),
});

const reproRequestSchema = z.strictObject({
  method: text,
  url: text,
  status: z.number().int(),
  body: z.string().max(BODY_MOST),
});

const reproMomentSchema = z.strictObject({
  // From 1, over all the test's days.
  number: count,
  day: count,
  did: text,
  expected: text,
  asExpected: z.boolean(),
  note: z.string().optional(),
  // The picture of the screen then, a file in the test's folder.
  shot: z.string().nullable().optional(),
  actions: z.array(reproActionSchema),
  requests: z.array(reproRequestSchema),
  errors: z.array(z.string()),
});

export const reproSchema = z.strictObject({
  version: z.literal(1),
  test: text,
  // The moment the bug happened at: the last of `moments`.
  at: count,
  app: z.strictObject({
    // Where it ran then, on the computer that ran the test.
    address: text,
    // The app as it is (main), or a prototype's branch.
    on: text,
    locale: z.string().nullable(),
    timeZone: z.string().nullable(),
  }),
  moments: z.array(reproMomentSchema).min(1),
});

export type Repro = z.infer<typeof reproSchema>;
type ReproMoment = z.infer<typeof reproMomentSchema>;
export type ReproAction = z.infer<typeof reproActionSchema>;
export type ReproRequest = z.infer<typeof reproRequestSchema>;

export const REPRO_BODY_MOST = BODY_MOST;

// The reproduction as a card's section: the bug's day in full, moment by
// moment, the days before folded away, each moment's code to run again.
export function reproText(repro: Repro): string {
  const last = repro.moments.at(-1);
  const day = last?.day ?? 1;
  const earlier = repro.moments.filter((moment) => moment.day < day);
  const today = repro.moments.filter((moment) => moment.day === day);
  const where = [
    `test ${repro.test}`,
    repro.app.on === "main" ? "the app as it is" : repro.app.on,
    repro.app.locale,
    repro.app.timeZone,
  ].filter(Boolean);
  return [
    "### How to reproduce",
    `From ${where.join(", ")}, at ${repro.app.address}.`,
    ...(earlier.length > 0
      ? [
          "",
          `<details><summary>Days before (moments ${rangeOf(earlier)})</summary>`,
          "",
          ...earlier.map(momentText),
          "</details>",
        ]
      : []),
    "",
    ...today.map(momentText),
  ].join("\n");
}

function rangeOf(moments: ReproMoment[]): string {
  const first = moments[0]?.number ?? 1;
  const last = moments.at(-1)?.number ?? first;
  return first === last ? String(first) : `${String(first)}–${String(last)}`;
}

function momentText(moment: ReproMoment): string {
  const code = moment.actions
    .map((action) =>
      action.failed ? `// failed: ${oneLine(action.failed)}` : action.code,
    )
    .filter(Boolean);
  const got = moment.asExpected ? "" : ` · got: ${moment.note ?? "not that"}`;
  return [
    `**${String(moment.number)}. Day ${String(moment.day)}: ${moment.did}** (expected: ${moment.expected}${got})`,
    ...(code.length > 0 ? ["```js", ...code, "```"] : []),
    ...moment.requests.map(
      (request) =>
        `- ${request.method} ${request.url} → ${String(request.status)}: \`${oneLine(request.body) || "no reply"}\``,
    ),
    ...moment.errors.map((error) => `- Console: \`${oneLine(error)}\``),
    "",
  ].join("\n");
}

const oneLine = (said: string) =>
  said.replaceAll(/\s+/g, " ").replaceAll("`", "'").trim().slice(0, 400);
