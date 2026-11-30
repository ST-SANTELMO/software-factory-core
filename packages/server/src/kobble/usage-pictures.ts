// The usage log's pictures: when a prototype is opened, a picture of it as
// it runs, at a computer's and a phone's width, kept with the exploration
// in the log's folder. Taken with Playwright's own command (the computer's
// Chrome, else Playwright's browser); when it cannot
// (no browser installed, the prototype did not start), nothing is kept and
// nobody is stopped.

import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { run } from "@software-factory/core";
import { resolveCommand } from "@software-factory/launcher";

import { NPX } from "../programs.ts";
import type { UsageLog } from "./usage-log.ts";

const SIZES = [
  { name: "computer", size: "1440,900" },
  { name: "phone", size: "390,844" },
];

export type Photograph = (
  url: string,
  file: string,
  size: string,
) => Promise<void>;

// Playwright's own command, at a fixed version, so it does not change under
// the factory; with the computer's Chrome first (no browser to download),
// else with Playwright's own browser when it is installed.
const PLAYWRIGHT = "playwright@1.57.0";

export const playwrightPhotograph: Photograph = async (url, file, size) => {
  // Through Node's own npx script: on Windows npx is npx.cmd, which Node
  // starts only through a shell.
  const take = (browser: string[]) => {
    const command = resolveCommand([
      NPX,
      "--yes",
      PLAYWRIGHT,
      "screenshot",
      ...browser,
      `--viewport-size=${size}`,
      "--wait-for-timeout=3000",
      url,
      file,
    ]);
    return run(command.file, command.args);
  };
  try {
    await take(["--channel=chrome"]);
  } catch {
    await take([]);
  }
};

export async function pictureOfPrototype(options: {
  usage: UsageLog;
  exploration: string;
  key: string;
  address: () => Promise<string>;
  photograph?: Photograph;
  now?: Date;
}): Promise<void> {
  const { usage, exploration, key } = options;
  const take = options.photograph ?? playwrightPhotograph;
  try {
    const url = await options.address();
    const folder = join(usage.folder, "prototypes", exploration);
    mkdirSync(folder, { recursive: true });
    const at = (options.now ?? new Date()).toISOString().replace(/[:.]/g, "-");
    for (const { name, size } of SIZES)
      await take(url, join(folder, `${key}-${at}-${name}.png`), size);
    usage.write(exploration, [{ event: "prototype-opened", key, url }]);
  } catch {
    // The log must never stop anyone's work.
  }
}
