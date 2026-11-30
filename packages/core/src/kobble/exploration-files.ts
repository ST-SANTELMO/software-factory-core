// The files kept in an exploration's folder (its board, plan card and
// made-up world), read and written checked against their shape.

import { existsSync } from "node:fs";
import { join } from "node:path";

import { z } from "zod";

import { KobbleRefused, readJson, writeAtomically } from "./files.ts";

// Read as it is now (when it was written in an earlier shape); none while
// missing.
export function readExplorationFile<T>(
  root: string,
  id: string,
  fileName: string,
  schema: z.ZodType<T>,
  now: (data: unknown) => unknown = (data) => data,
): T | null {
  const file = join(root, "explorations", id, fileName);
  if (!existsSync(file)) return null;
  const name = `explorations/${id}/${fileName}`;
  const parsed = schema.safeParse(now(readJson(file, name)));
  if (!parsed.success)
    throw new KobbleRefused(
      `${name} does not fit: ${z.prettifyError(parsed.error)}`,
    );
  return parsed.data;
}

export function saveExplorationFile<T>(
  root: string,
  id: string,
  fileName: string,
  schema: z.ZodType<T>,
  data: T,
): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success)
    throw new KobbleRefused(
      `${fileName} does not fit: ${z.prettifyError(parsed.error)}`,
    );
  writeAtomically(join(root, "explorations", id, fileName), parsed.data);
  return parsed.data;
}
