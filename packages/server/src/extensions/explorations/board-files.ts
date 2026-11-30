// Any file a person puts on the board besides a picture (a PDF, a text, a
// spreadsheet, a slide deck, a recording …), kept in the exploration's
// files/ folder under a name of its own with the file's own ending, and
// how the page is given it back: shown in the browser when that is safe
// (a PDF, plain text, sound, a film), otherwise downloaded.

import { randomUUID } from "node:crypto";
import { extname } from "node:path";

import type { KobbleStore, Thing } from "@software-factory/core";
import { z } from "zod";

import { FileAnswer } from "../../http.ts";
import { Refused } from "../../refused.ts";
import { newId, withThing } from "./board-things.ts";
import type { ExplorationTalks } from "./talks.ts";

// A file comes as a data address: its type (maybe none) and its bytes.
const DATA = /^data:([^;,]*)(?:;[^;,]*)*;base64,([A-Za-z0-9+/=]*)$/;
// Up to 25 MB: a long PDF, a short recording.
export const FILE_MOST_BYTES = 25 * 1024 * 1024;

// What the browser may show itself; anything else is downloaded, so a
// page or a script a person dropped never runs inside the factory.
const SHOWN: Record<string, string> = {
  ".pdf": "application/pdf",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/plain; charset=utf-8",
  ".csv": "text/plain; charset=utf-8",
  ".tsv": "text/plain; charset=utf-8",
  ".json": "text/plain; charset=utf-8",
  ".log": "text/plain; charset=utf-8",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

// The file's own ending, in small letters, when it has a plain one.
function endingOf(title: string): string {
  const ending = extname(title).toLowerCase();
  return /^\.[a-z0-9]{1,10}$/.test(ending) ? ending : "";
}

export function addFile(
  store: KobbleStore,
  talks: ExplorationTalks,
  id: string,
  body: unknown,
): Thing {
  const { title, data, x, y } = z
    .object({
      title: z.string().trim().min(1).default("File"),
      data: z.string(),
      // Where on the board it was dropped (not laid out).
      x: z.number().optional(),
      y: z.number().optional(),
    })
    .catch({ title: "File", data: "" })
    .parse(body);
  const found = DATA.exec(data);
  if (!found || found[2] === undefined)
    throw new Refused("That file could not be read.");
  const bytes = Buffer.from(found[2], "base64");
  if (bytes.length > FILE_MOST_BYTES)
    throw new Refused("The file is larger than 25 MB: take a smaller one.");
  const name = store.saveOwn(
    id,
    "files",
    `${randomUUID().slice(0, 8)}${endingOf(title)}`,
    bytes,
  );
  const board = store.board(id);
  const thing: Thing = {
    id: newId(board, "file"),
    kind: "file",
    agreed: false,
    place: x !== undefined && y !== undefined ? { x, y } : null,
    by: "person",
    title: title.slice(0, 120),
    file: name,
    type: (found[1] ?? "").slice(0, 200) || "application/octet-stream",
    size: bytes.length,
  };
  store.saveBoard(id, withThing(board, thing));
  talks.personDid(id, `added a file, ${thing.id} (“${thing.title}”)`, [
    thing.id,
  ]);
  return thing;
}

// The file as the page gets it: shown when that is safe, otherwise
// downloaded under the name it came with.
export function fileAnswer(store: KobbleStore, id: string, name: string) {
  const file = store.ownFile(id, "files", name);
  if (!file) throw new Refused("There is no such file.");
  const shown = SHOWN[extname(file)];
  if (shown) return new FileAnswer(file, shown);
  const thing = store
    .board(id)
    .things.find(
      (one): one is Extract<Thing, { kind: "file" }> =>
        one.kind === "file" && one.file === name,
    );
  return new FileAnswer(file, "application/octet-stream", {
    download: thing?.title ?? name,
  });
}
