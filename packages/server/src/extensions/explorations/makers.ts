// What the conversation's kobold may have made, and how: the prototypes'
// makers and the hand-off, as the explorations' routes give them to it.

import { z } from "zod";

import type { Way } from "./deeper.ts";
import type { ChangeStart } from "./prototypes.ts";

// What making a choice's prototype is asked: the choice, its options (none:
// all), the page it opens on, and where its maker starts.
export type MakeAsked = [
  choice: string,
  options: string[],
  opens?: string,
  start?: string,
];

// Where the maker starts, as the kobold's make_prototype takes it.
export const START = z
  .string()
  .max(2000)
  .optional()
  .describe(
    "Where the maker starts, from what you already read: the files the change goes into (paths) and the facts about the code it needs, a few lines. The maker goes straight there instead of reading the code again.",
  );

export type Makers = {
  // What the exploration's prototypes being made do now.
  making: (id: string) => string[];
  make: (id: string, ...asked: MakeAsked) => void;
  // A prototype changed in its copy (now, or once its maker is done);
  // another way added as a variant (its letter).
  change: (id: string, prototype: string, change: string) => ChangeStart;
  another: (id: string, prototype: string, way: Way) => string;
  // The kept variant as the base, new ones refining it (their letters).
  deeper: (
    id: string,
    prototype: string,
    keep: string,
    ways: Way[],
  ) => string[];
  // Hands the exploration off, as the Hand off button does.
  handOff: (id: string, split?: boolean) => Promise<string>;
  // A thing taken off the board, when a prototype: refused while its maker
  // is on it; else what runs of it stops.
  release: (id: string, thing: string) => void;
};
