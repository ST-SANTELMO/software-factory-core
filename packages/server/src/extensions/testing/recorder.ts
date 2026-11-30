// What the persona did in the browser, moment by moment: the persona agent
// reaches the browser (Playwright's MCP server) through this recorder,
// which passes every message on unchanged and keeps, for each tool the
// agent used, the Playwright code it ran (with the values typed), the page
// it was on after, and what the console got meanwhile: the failed requests
// (request-watch.ts) and the errors. The runner says which moment the
// persona is at ("Step 3: …"); each action belongs to that moment.

import { readFileSync } from "node:fs";
import {
  createServer,
  type IncomingMessage,
  type Server,
  type ServerResponse,
} from "node:http";
import type { AddressInfo } from "node:net";
import { basename, join } from "node:path";

import type { ReproAction, ReproRequest } from "@software-factory/core";

import { isRequestLine, requestOf } from "../../kobble/request-watch.ts";

export type Recorded = {
  actions: ReproAction[];
  requests: ReproRequest[];
  errors: string[];
};

// A tool's answer, as the recorder reads it.
export type ToolAnswer = { text: string; isError: boolean };

const CODE = /### Ran Playwright code\n```js\n([\s\S]*?)\n```/;
const PAGE = /^- Page URL: (.+)$/m;
const CONSOLE = /New console entries: (\S+?)#L(\d+)(?:-L(\d+))?/;
const ERROR_MARK = "[ERROR]";
const FAILED_LOAD = "Failed to load resource";
// Headers the recorder sets itself (the body is passed on as it comes).
const OWN_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "content-encoding",
  "transfer-encoding",
  "keep-alive",
]);

// The picture the persona saves after each step: "d2-3.png", day 2's third.
const SHOT = /d\d+-(\d+)\.png$/;
// Tools that only take the picture: not part of what the persona did.
const PICTURE = "browser_take_screenshot";

export class BrowserRecorder {
  // The moment the persona is at now, from 1 over all the test's days. The
  // runner sets it when a day starts and when the persona writes "Step N:";
  // each step's picture moves it on to the next.
  moment = 1;
  // The day's first moment, from 1 over all the days.
  first = 1;
  private readonly kept = new Map<number, Recorded>();
  private readonly target: URL;
  private readonly folder: string;
  private server: Server | null = null;
  private port = 0;

  constructor(target: string, folder: string) {
    this.target = new URL(target);
    this.folder = folder;
  }

  get url(): string {
    return `http://127.0.0.1:${String(this.port)}${this.target.pathname}`;
  }

  async start(): Promise<this> {
    const server = createServer((request, response) => {
      void this.pass(request, response);
    });
    await new Promise<void>((done) => {
      server.listen({ port: 0, host: "127.0.0.1" }, done);
    });
    this.server = server;
    this.port = (server.address() as AddressInfo).port;
    return this;
  }

  close(): void {
    this.server?.closeAllConnections();
    this.server?.close();
  }

  // What was recorded at a moment.
  at(moment: number): Recorded {
    return this.kept.get(moment) ?? { actions: [], requests: [], errors: [] };
  }

  // A tool the persona used at a moment, and its answer; the picture after
  // a step ends that step's moment.
  record(moment: number, call: ToolCall, answer: ToolAnswer): void {
    const kept = this.at(moment);
    if (call.name === PICTURE) this.pictured(call.shot);
    else {
      const action = actionOf(call.name, answer);
      if (action) kept.actions.push(action);
    }
    const { requests, errors } = this.consoleOf(answer.text);
    kept.requests.push(...requests);
    kept.errors.push(...errors.filter((one) => !kept.errors.includes(one)));
    this.kept.set(moment, kept);
  }

  // The picture after a step: the next step's moment begins.
  private pictured(file: string | undefined): void {
    const step = SHOT.exec(file ?? "")?.[1];
    if (step) this.moment = this.first + Number(step);
  }

  // The console lines the answer points at, read from the test's folder.
  private consoleOf(text: string): Omit<Recorded, "actions"> {
    const found = CONSOLE.exec(text);
    if (!found?.[1]) return { requests: [], errors: [] };
    const from = Number(found[2]);
    const to = Number(found[3] ?? found[2]);
    let lines: string[];
    try {
      lines = readFileSync(join(this.folder, basename(found[1])), "utf8")
        .split("\n")
        .slice(from - 1, to);
    } catch {
      return { requests: [], errors: [] };
    }
    const requests = lines.map(requestOf).filter((one) => one !== null);
    const errors = lines
      .filter((line) => line.includes(ERROR_MARK) && !isRequestLine(line))
      .map((line) => line.slice(line.indexOf(ERROR_MARK) + ERROR_MARK.length))
      .map((line) => line.trim())
      // A failed load the watch reported as a request is said once.
      .filter(
        (line) =>
          !line.startsWith(FAILED_LOAD) ||
          !requests.some((request) => line.includes(request.url)),
      );
    return { requests, errors };
  }

  // One message passed on to the browser, and its answer back; a tool's
  // call and answer recorded on the way.
  private async pass(
    request: IncomingMessage,
    response: ServerResponse,
  ): Promise<void> {
    const moment = this.moment;
    const body = await bodyOf(request);
    const call = toolCallOf(body);
    try {
      const answer = await fetch(new URL(request.url ?? "/", this.target), {
        method: request.method ?? "GET",
        headers: headersOf(request),
        ...(body.length > 0 ? { body: new Uint8Array(body) } : {}),
      });
      response.writeHead(answer.status, responseHeaders(answer));
      const said = await passOn(answer, response, call !== null);
      response.end();
      const tool = call && answerOf(said, call.id);
      if (call && tool) this.record(moment, call, tool);
    } catch {
      if (!response.headersSent) response.writeHead(502);
      response.end();
    }
  }
}

// The answer passed on piece by piece as it comes (a stream stays open),
// and kept when it is to be read.
async function passOn(
  answer: Response,
  response: ServerResponse,
  keep: boolean,
): Promise<string> {
  const said: Buffer[] = [];
  if (!answer.body) return "";
  for await (const chunk of answer.body) {
    const piece = Buffer.from(chunk);
    if (keep) said.push(piece);
    response.write(piece);
  }
  return Buffer.concat(said).toString();
}

// What the persona did with a tool: the code it ran, or why it failed;
// none for a tool that only looks.
function actionOf(tool: string, answer: ToolAnswer): ReproAction | null {
  const code = CODE.exec(answer.text)?.[1]?.trim() ?? null;
  if (!code && !answer.isError) return null;
  return {
    tool,
    code,
    page: PAGE.exec(answer.text)?.[1]?.trim() ?? null,
    failed: answer.isError ? answer.text.trim().slice(0, 400) : null,
  };
}

async function bodyOf(request: IncomingMessage): Promise<Buffer> {
  const pieces: Buffer[] = [];
  for await (const piece of request) pieces.push(piece as Buffer);
  return Buffer.concat(pieces);
}

function headersOf(request: IncomingMessage): Record<string, string> {
  const headers: Record<string, string> = {};
  for (const [name, value] of Object.entries(request.headers))
    if (!OWN_HEADERS.has(name) && value !== undefined)
      headers[name] = Array.isArray(value) ? value.join(", ") : value;
  return headers;
}

function responseHeaders(answer: Response): Record<string, string> {
  const headers: Record<string, string> = {};
  answer.headers.forEach((value, name) => {
    if (!OWN_HEADERS.has(name)) headers[name] = value;
  });
  return headers;
}

// The tool a message calls ({"method":"tools/call","params":{"name":…}}),
// or null for any other message.
export type ToolCall = {
  id: string | number;
  name: string;
  // The picture's file, for a screenshot.
  shot?: string;
};

export function toolCallOf(body: Buffer): ToolCall | null {
  try {
    const message = JSON.parse(body.toString()) as {
      id?: string | number;
      method?: string;
      params?: { name?: string; arguments?: { filename?: unknown } };
    };
    if (message.method !== "tools/call" || message.id === undefined)
      return null;
    const shot = message.params?.arguments?.filename;
    return {
      id: message.id,
      name: message.params?.name ?? "tool",
      ...(typeof shot === "string" ? { shot } : {}),
    };
  } catch {
    return null;
  }
}

// The answer to a call, from a JSON reply or from the events of a stream
// ("data: {…}" lines).
export function answerOf(said: string, id: string | number): ToolAnswer | null {
  const messages = said.trimStart().startsWith("{")
    ? [said]
    : said
        .split("\n")
        .filter((line) => line.startsWith("data:"))
        .map((line) => line.slice(5));
  for (const message of messages) {
    const answer = parsed(message);
    if (answer?.id !== id || !answer.result) continue;
    const text = (answer.result.content ?? [])
      .map((part) => (part.type === "text" ? (part.text ?? "") : ""))
      .join("\n");
    return { text, isError: answer.result.isError === true };
  }
  return null;
}

type Answer = {
  id?: string | number;
  result?: {
    content?: { type?: string; text?: string }[];
    isError?: boolean;
  };
};

function parsed(message: string): Answer | null {
  try {
    return JSON.parse(message) as Answer;
  } catch {
    return null;
  }
}
