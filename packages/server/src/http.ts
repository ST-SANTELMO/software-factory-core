// The server's answers in JSON (or a file, when a route answers with one),
// and a request's body read as JSON.

import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";

import { Refused } from "./refused.ts";

// One of the server's routes: the answer to a request, by its body and
// address.
export type Route = (body: unknown, url: URL) => unknown;

// A file a route answers with, such as a picture, and its type.
export class FileAnswer {
  readonly file: string;
  readonly type: string;
  // The name it is saved under, when the browser should download it
  // rather than show it.
  readonly download: string | undefined;
  constructor(file: string, type: string, options?: { download?: string }) {
    this.file = file;
    this.type = type;
    this.download = options?.download;
  }
}

// A download's name for the header, any letter kept (RFC 6266).
function downloadHeader(name: string): string {
  const plain = name.replace(/[^\x20-\x7e]|["\\]/g, "_");
  return `attachment; filename="${plain}"; filename*=UTF-8''${encodeURIComponent(name)}`;
}

export function send(
  response: ServerResponse,
  status: number,
  body: unknown,
): void {
  if (body instanceof FileAnswer) {
    response.writeHead(status, {
      "content-type": body.type,
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      ...(body.download === undefined
        ? {}
        : { "content-disposition": downloadHeader(body.download) }),
    });
    response.end(readFileSync(body.file));
    return;
  }
  response.writeHead(status, {
    "content-type": "application/json",
    "cache-control": "no-store",
  });
  response.end(JSON.stringify(body));
}

export async function readBody(incoming: IncomingMessage): Promise<unknown> {
  let text = "";
  for await (const chunk of incoming) text += String(chunk);
  if (!text) return {};
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new Refused("That request was not understood.");
  }
}
