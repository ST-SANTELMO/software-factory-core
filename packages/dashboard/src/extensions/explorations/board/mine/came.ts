// What a paste or a drop brings to the board: files (pictures, PDFs, texts,
// spreadsheets, recordings, anything) for a card each, or a web address
// (copied, or a link dragged from a browser) for a link card; anything else
// brings nothing. Files win when both come, as copying a picture from a page
// brings the page's address too.

import { addressOf } from "./address.ts";

export type Came = { files: File[] } | { link: string };

// The parts of a clipboard or a drag the board reads.
export type Brought = {
  files: ArrayLike<File>;
  getData: (type: string) => string;
};

// The pictures the kobold can look at itself (as Claude takes them: these
// four kinds, up to 3.7 MB) go on a picture card; any other file on a file
// card.
const PICTURE_TYPES = ["image/png", "image/jpeg", "image/gif", "image/webp"];
const PICTURE_MOST_BYTES = (5 * 1024 * 1024 * 3) / 4;

export const isPicture = (file: Pick<File, "type" | "size">) =>
  PICTURE_TYPES.includes(file.type) && file.size <= PICTURE_MOST_BYTES;

export function cameAs(brought: Brought | null): Came | null {
  if (!brought) return null;
  const files = Array.from(brought.files);
  if (files.length > 0) return { files };
  const first = brought
    .getData("text/uri-list")
    .split(/\r?\n/)
    .find((line) => line && !line.startsWith("#"));
  const link = addressOf(first ?? brought.getData("text/plain"));
  return link ? { link } : null;
}
