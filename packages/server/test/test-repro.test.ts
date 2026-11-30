import assert from "node:assert/strict";
import { cpSync, mkdtempSync, writeFileSync } from "node:fs";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import {
  type Claude,
  KobbleStore,
  type Repro,
  reproText,
} from "@software-factory/core";

import type { Cards } from "../src/cards/cards.ts";
import { requestOf } from "../src/kobble/request-watch.ts";
import { fixSignal } from "../src/extensions/signals/actions.ts";
import {
  answerOf,
  BrowserRecorder,
} from "../src/extensions/testing/recorder.ts";
import { TestRuns } from "../src/extensions/testing/runs.ts";
import { plugsOf } from "./plugs.ts";

// A bug from a test comes with how to reproduce it, as data: the moments up
// to it, each with the Playwright code the persona's browser ran (the exact
// values typed), the requests that failed and the console's errors. The
// recorder sits between the persona agent and the browser; a card made for
// the bug says how to reproduce it.

const ACME = join(import.meta.dirname, "..", "..", "..", "examples", "acme");

const SAVE_LINE = `[     167ms] [ERROR] [kobble:request] {"method":"POST","url":"http://localhost:4300/api/save","status":400,"body":"{\\"error\\":\\"Deposit (fld_deposit) must be smaller than 1e+12\\"}"} @ http://localhost:4300/watch-requests.js:4`;
const CONSOLE_LOG = [
  "[     166ms] [ERROR] Failed to load resource: the server responded with a status of 400 (Bad Request) @ http://localhost:4300/api/save:1",
  SAVE_LINE,
  "[     170ms] [ERROR] Uncaught TypeError: amount is undefined @ app.js:9",
].join("\n");

// The answers Playwright's MCP server gives, as a stream of events.
const ANSWERS: Record<string, string> = {
  browser_navigate:
    "### Ran Playwright code\n```js\nawait page.goto('http://localhost:4300/');\n```\n### Page\n- Page URL: http://localhost:4300/",
  browser_type:
    "### Ran Playwright code\n```js\nawait page.getByRole('textbox', { name: 'Deposit' }).fill('2000000000000');\n```",
  browser_click:
    "### Ran Playwright code\n```js\nawait page.getByRole('button', { name: 'Save' }).click();\n```\n### Page\n- Page URL: http://localhost:4300/\n### Events\n- New console entries: out/console-1.log#L1-L3",
  browser_snapshot: "### Page\n- Page URL: http://localhost:4300/",
  browser_take_screenshot:
    "### Ran Playwright code\n```js\nawait page.screenshot({ path: 'd1-1.png' });\n```",
};

async function fakeBrowser(): Promise<{ url: string; server: Server }> {
  const server = createServer((request, response) => {
    let body = "";
    request.on("data", (piece: Buffer) => (body += piece.toString()));
    request.on("end", () => {
      const message = JSON.parse(body || "{}") as {
        id?: number;
        params?: { name?: string };
      };
      const name = message.params?.name ?? "";
      const text = ANSWERS[name] ?? "### Error\nNo such element";
      const result = {
        content: [{ type: "text", text }],
        ...(ANSWERS[name] ? {} : { isError: true }),
      };
      response.writeHead(200, { "content-type": "text/event-stream" });
      response.end(
        `event: message\ndata: ${JSON.stringify({ result, jsonrpc: "2.0", id: message.id })}\n\n`,
      );
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as AddressInfo;
  return { url: `http://127.0.0.1:${String(port)}/mcp`, server };
}

let calls = 0;
async function use(
  url: string,
  name: string,
  args: Record<string, string> = {},
): Promise<string> {
  calls += 1;
  const answer = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: calls,
      method: "tools/call",
      params: { name, arguments: args },
    }),
  });
  return answer.text();
}

test("a failed request's console line reads back as the request", () => {
  assert.deepEqual(requestOf(SAVE_LINE), {
    method: "POST",
    url: "http://localhost:4300/api/save",
    status: 400,
    body: '{"error":"Deposit (fld_deposit) must be smaller than 1e+12"}',
  });
  assert.equal(requestOf("[ERROR] Something else"), null);
  assert.equal(answerOf('{"id":2,"result":{"content":[]}}', 3), null);
});

test("the recorder passes each message on and keeps each action at its moment", async () => {
  const folder = mkdtempSync(join(tmpdir(), "recorder-"));
  writeFileSync(join(folder, "console-1.log"), CONSOLE_LOG);
  const browser = await fakeBrowser();
  const recorder = await new BrowserRecorder(browser.url, folder).start();
  try {
    await use(recorder.url, "browser_navigate");
    // The picture after the first step: what comes next is the second.
    await use(recorder.url, "browser_take_screenshot", {
      filename: join(folder, "d1-1.png"),
    });
    await use(recorder.url, "browser_type");
    await use(recorder.url, "browser_snapshot");
    const said = await use(recorder.url, "browser_click");
    await use(recorder.url, "browser_hover");
    // Passed on unchanged.
    assert.match(said, /getByRole\('button', \{ name: 'Save' \}\)/);
    assert.deepEqual(
      recorder.at(1).actions.map((one) => one.code),
      ["await page.goto('http://localhost:4300/');"],
    );
    const second = recorder.at(2);
    // The snapshot only looked; the hover failed, and says why.
    assert.deepEqual(
      second.actions.map((one) => [one.tool, one.page, one.failed]),
      [
        ["browser_type", null, null],
        ["browser_click", "http://localhost:4300/", null],
        ["browser_hover", null, "### Error\nNo such element"],
      ],
    );
    assert.match(second.actions[0]?.code ?? "", /fill\('2000000000000'\)/);
    assert.equal(second.requests[0]?.status, 400);
    // The failed load is the request, said once; the other error stays.
    assert.deepEqual(second.errors, [
      "Uncaught TypeError: amount is undefined @ app.js:9",
    ]);
  } finally {
    recorder.close();
    browser.server.close();
  }
});

function acmeStore(): { folder: string; store: KobbleStore } {
  const folder = mkdtempSync(join(tmpdir(), "test-repro-"));
  cpSync(join(ACME, "factory", "kobble"), join(folder, "kobble"), {
    recursive: true,
  });
  return { folder, store: new KobbleStore(folder) };
}

// A persona who opens the app on day 1, and on day 2 enters a deposit too
// big; the analyst files it as a bug at moment 2.
function giuliaClaude(store: KobbleStore, prompts: string[]): Claude {
  return {
    run: async (options) => {
      prompts.push(options.prompt);
      if (options.prompt.startsWith("Part 2"))
        return {
          ok: true,
          text: JSON.stringify({
            signals: [
              { type: "bug", text: "Saving a big deposit fails", step: 2 },
              { type: "idea", text: "Show the limit", step: 2 },
            ],
          }),
        };
      const url = options.mcp?.url ?? "";
      const day = prompts.filter((one) => one.startsWith("Part 1")).length;
      options.onText?.("Step 1: Opening the app");
      if (day === 1) {
        await use(url, "browser_navigate");
        await use(url, "browser_take_screenshot", { filename: "d1-1.png" });
      } else {
        writeFileSync(
          join(store.testShots("T-0004"), "console-1.log"),
          CONSOLE_LOG,
        );
        await use(url, "browser_type");
        await use(url, "browser_click");
      }
      const steps = [
        day === 1
          ? { did: "Opened the app", expected: "Home", asExpected: true }
          : {
              did: "Saved a deposit of 2,000,000,000,000",
              expected: "It is saved",
              asExpected: false,
              note: "Something went wrong",
            },
      ];
      return { ok: true, text: JSON.stringify({ steps }) };
    },
  };
}

test("a bug from a test is kept with how to reproduce it, and its card says so", async () => {
  const { folder, store } = acmeStore();
  const browser = await fakeBrowser();
  const prompts: string[] = [];
  const plugs = plugsOf(store);
  const runs = new TestRuns({
    claude: giuliaClaude(store, prompts),
    cwd: folder,
    store: () => store,
    personas: () => plugs.personas,
    signals: () => plugs.signals,
    apps: () => [],
    app: () => Promise.resolve("http://localhost:4300"),
    browser: () => Promise.resolve({ url: browser.url, close() {} }),
    onChange: () => {},
  });
  try {
    runs.start({
      persona: "mia",
      title: "Deposits",
      days: [
        { title: "Monday", situations: ["Opens the app"] },
        { title: "Tuesday", situations: ["Saves a deposit"] },
      ],
    });
    await runs.settled();
  } finally {
    browser.server.close();
  }
  // The analyst heard the failed request at its moment.
  assert.match(
    prompts.at(-1) ?? "",
    /Moment 2: POST http:\/\/localhost:4300\/api\/save → 400/,
  );
  const [bug, idea] = plugs.signals.all().slice(-2);
  assert.equal(idea?.repro, undefined);
  const repro = bug?.repro;
  assert.ok(repro);
  assert.equal(repro.at, 2);
  assert.deepEqual(repro.app, {
    address: "http://localhost:4300",
    on: "main",
    locale: null,
    timeZone: null,
  });
  assert.deepEqual(
    repro.moments.map((one) => [one.number, one.day, one.actions.length]),
    [
      [1, 1, 1],
      [2, 2, 2],
    ],
  );
  assert.equal(repro.moments[1]?.requests[0]?.status, 400);

  const made: string[] = [];
  const cards = {
    create: (_title: string, body: string) => {
      made.push(body);
      return Promise.resolve({ number: 90, url: "https://example.com/90" });
    },
  } as unknown as Cards;
  await fixSignal(store, bug.id, () => cards);
  assert.match(made[0] ?? "", /### How to reproduce/);
  assert.match(made[0] ?? "", /fill\('2000000000000'\)/);
});

const REPRO: Repro = {
  version: 1,
  test: "T-0004",
  at: 2,
  app: {
    address: "http://localhost:4300",
    on: "main",
    locale: "it-IT",
    timeZone: "Europe/Rome",
  },
  moments: [
    {
      number: 1,
      day: 1,
      did: "Opened the app",
      expected: "Home",
      asExpected: true,
      actions: [
        {
          tool: "browser_navigate",
          code: "await page.goto('http://localhost:4300/');",
          page: "http://localhost:4300/",
          failed: null,
        },
      ],
      requests: [],
      errors: [],
    },
    {
      number: 2,
      day: 2,
      did: "Saved a deposit",
      expected: "It is saved",
      asExpected: false,
      note: "Something went wrong",
      actions: [
        {
          tool: "browser_hover",
          code: null,
          page: null,
          failed: "### Error\nNo such element",
        },
      ],
      requests: [
        {
          method: "POST",
          url: "http://localhost:4300/api/save",
          status: 400,
          body: "",
        },
      ],
      errors: ["Uncaught `x`"],
    },
  ],
};

test("a reproduction reads as a card's section: the bug's day in full, the days before folded", () => {
  assert.equal(
    reproText(REPRO),
    [
      "### How to reproduce",
      "From test T-0004, the app as it is, it-IT, Europe/Rome, at http://localhost:4300.",
      "",
      "<details><summary>Days before (moments 1)</summary>",
      "",
      "**1. Day 1: Opened the app** (expected: Home)",
      "```js",
      "await page.goto('http://localhost:4300/');",
      "```",
      "",
      "</details>",
      "",
      "**2. Day 2: Saved a deposit** (expected: It is saved · got: Something went wrong)",
      "```js",
      "// failed: ### Error No such element",
      "```",
      "- POST http://localhost:4300/api/save → 400: `no reply`",
      "- Console: `Uncaught 'x'`",
      "",
    ].join("\n"),
  );
});
