import assert from "node:assert/strict";
import { test } from "node:test";

import { boardText } from "../src/extensions/explorations/board-things.ts";
import { explorationsFactory } from "./explorations-factory.ts";

// Any file a person puts on an exploration's board besides a picture: kept
// in its files/ folder, given back shown or downloaded, and told to the
// kobold with where to read it.

test("people put any other file on the board: shown when safe, else downloaded, and the kobold told where to read it", async () => {
  const factory = await explorationsFactory();
  try {
    const put = (title: string, data: string) =>
      factory.press("/file", { id: "X-1", title, data, x: 40, y: 60 });
    const pdf = await put(
      "Bakery offer.pdf",
      `data:application/pdf;base64,${Buffer.from("%PDF-1.4").toString("base64")}`,
    );
    const file = pdf.body.thing as {
      id: string;
      file: string;
      type: string;
      size: number;
      place: { x: number; y: number };
    };
    assert.equal(file.id, "file-1");
    assert.match(file.file, /^[\w-]+\.pdf$/);
    assert.equal(file.type, "application/pdf");
    assert.equal(file.size, 8);
    assert.deepEqual(file.place, { x: 40, y: 60 });
    const shown = await fetch(
      `${factory.base}/api/kobble/explorations/file?id=X-1&name=${file.file}`,
    );
    assert.equal(shown.headers.get("content-type"), "application/pdf");
    assert.equal(shown.headers.get("content-disposition"), null);
    assert.equal(await shown.text(), "%PDF-1.4");
    // A page or a spreadsheet is downloaded under its own name, never shown.
    const page = await put(
      "Café menu.html",
      "data:text/html;base64,PGI+aGk8L2I+",
    );
    const kept = (page.body.thing as { file: string }).file;
    const downloaded = await fetch(
      `${factory.base}/api/kobble/explorations/file?id=X-1&name=${kept}`,
    );
    assert.equal(
      downloaded.headers.get("content-type"),
      "application/octet-stream",
    );
    assert.equal(
      downloaded.headers.get("content-disposition"),
      `attachment; filename="Caf_ menu.html"; filename*=UTF-8''Caf%C3%A9%20menu.html`,
    );
    // A file without a type or an ending still goes on.
    const plain = await put("notes", "data:;base64,aGk=");
    assert.equal(
      (plain.body.thing as { type: string }).type,
      "application/octet-stream",
    );
    assert.equal(
      (await put("broken", "not a file")).body.error,
      "That file could not be read.",
    );
    assert.equal(
      (
        await fetch(
          `${factory.base}/api/kobble/explorations/file?id=X-1&name=..%2Fboard.json`,
        )
      ).status,
      409,
    );
    const board = factory.store.board("X-1");
    const exploration = factory.store.get("explorations", "X-1");
    assert.ok(exploration);
    assert.match(
      boardText(exploration, board),
      new RegExp(
        `a file, Bakery offer\\.pdf \\(application/pdf, 8 B; read factory/kobble/explorations/X-1/files/${file.file.replace(".", "\\.")}`,
      ),
    );
    // The team takes it off again.
    await factory.press("/board", {
      id: "X-1",
      do: { act: "remove", id: "file-1" },
    });
    assert.ok(
      !factory.store.board("X-1").things.some((t) => t.id === "file-1"),
    );
  } finally {
    factory.close();
  }
});
