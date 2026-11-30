// Split it: a hand-off too big for one card (over the team's limit,
// later.ts) is handed off as its parts (parts.ts), each a thin piece that
// works on its own, in the order to build. Each becomes a card in To do
// that waits for the one before it (blocked by): the builder builds them
// one after another, each with its own pull request, from the same agreed
// prototype.

import type {
  Exploration,
  KobbleStore,
  HandOffPart,
} from "@software-factory/core";

import type { Cards } from "../../cards/cards.ts";
import { Refused } from "../../refused.ts";
import {
  cardText,
  type HandedOff,
  withoutLater,
  type Written,
} from "./later.ts";
import { partText } from "./parts.ts";

// Handed off split: the parts' cards, made in the backlog, each waiting
// for the one before, then put in To do (so the builder never sees one in
// To do before it waits). An exploration of a Backlog issue fills in that
// issue with the first part.
async function handOffParts(
  cards: Cards,
  exploration: Exploration,
  prototype: string | undefined,
): Promise<{ number: number; url: string }[]> {
  const kept = exploration.later;
  const parts = kept?.parts ?? [];
  if (!kept || parts.length < 2)
    throw new Refused(`${exploration.id} has no parts to split it into.`);
  const made: { number: number; url: string }[] = [];
  for (const [index, part] of parts.entries()) {
    const written: Written = {
      spec: partText(part, index, parts, kept.spec),
      estimate: part.estimate,
    };
    const text = cardText(written, exploration, prototype);
    made.push(await partCard(cards, exploration, index, part, text));
  }
  for (const [index, card] of made.entries()) {
    const before = made[index - 1];
    if (before) await cards.dependOn(card.number, before.number);
  }
  for (const card of made) await cards.move(card.number, "todo");
  return made;
}

async function partCard(
  cards: Cards,
  exploration: Exploration,
  index: number,
  part: HandOffPart,
  text: string,
): Promise<{ number: number; url: string }> {
  const title = `${exploration.title} · ${String(index + 1)}: ${part.title}`;
  if (index > 0 || !exploration.issue) {
    const card = await cards.create(title, text, "backlog");
    return { number: card.number, url: card.url };
  }
  await cards.bring(exploration.issue);
  await cards.writePlan(exploration.issue, text);
  const { url } = await cards.show(exploration.issue);
  return { number: exploration.issue, url };
}

// The exploration handed off as its parts' cards, and closed: handoff.md
// lists them, and the first is the card it was handed off as.
export async function handOffSplit(
  store: KobbleStore,
  cards: Cards,
  exploration: Exploration,
  prototype: string | undefined,
): Promise<HandedOff> {
  const made = await handOffParts(cards, exploration, prototype);
  const [first] = made;
  if (!first) throw new Refused(`${exploration.id} has no parts.`);
  const list = made.map((one) => `#${String(one.number)}`).join(", ");
  store.saveHandoff(
    exploration.id,
    `# ${exploration.title}\n\n${exploration.later?.spec ?? ""}\n\nHanded off split, as ${list}.\n`,
  );
  const now = store.get("explorations", exploration.id) ?? exploration;
  store.put("explorations", {
    ...withoutLater(now),
    status: "handed-off",
    work: first.number,
  });
  return {
    later: false,
    issue: first.number,
    url: first.url,
    estimate: exploration.later?.estimate ?? null,
    parts: made,
  };
}
