// What a board still lacks before it can be handed off, the same rules the
// server refuses by (`prototypeToHandOff`, `planGap`): the button says it
// in words, so nobody is left guessing why it is off. Plain rules, so they
// are checked. A prototype never made (its copy could not be made) is left
// out, as the server leaves it out: nothing in it to build from.

import type { ExplorationPage } from "@/api/client";

import type { Thing } from "./board/nodes";

export type Missing =
  "prototype" | "variant" | "plan" | "questioned" | "something";

type Card = ExplorationPage["card"];
type Made = Extract<Thing, { kind: "prototype" }>;

// A prototype on the board is handed off agreed, with its variant chosen,
// or not at all.
function prototypeMissing(made: Made[]): Missing | null {
  const agreed = made.find((one) => one.agreed);
  if (!agreed) return "prototype";
  const several = (agreed.variants?.length ?? 0) > 1;
  return several && !agreed.variant ? "variant" : null;
}

// What the plan still lacks: nothing written at all (an older exploration),
// a part of Product, UI/UX and Tech with nothing in it, or a line the team
// asked about that Doodle has not taken up.
export function planGap(card: Card): "empty" | "missing" | "questioned" | null {
  const areas = ["product", "uiux", "tech", "testing"] as const;
  if (!card || areas.every((area) => card[area].length === 0)) return "empty";
  if (areas.some((area) => card[area].some((one) => one.questioned)))
    return "questioned";
  return areas.slice(0, 3).some((area) => card[area].length === 0)
    ? "missing"
    : null;
}

export function handOffMissing(
  things: readonly Thing[],
  unmade: readonly string[] = [],
  card: Card = null,
): Missing | null {
  const plan = planGap(card);
  if (plan === "questioned") return "questioned";
  const made = things.filter(
    (one): one is Made => one.kind === "prototype" && !unmade.includes(one.key),
  );
  if (made.length > 0) return prototypeMissing(made);
  if (plan === "missing") return "plan";
  // An older exploration with no plan: a choice picked on its board.
  const picked = things.some(
    (one) => one.kind === "choice" && one.chosen !== null,
  );
  return plan === null || picked ? null : "something";
}
