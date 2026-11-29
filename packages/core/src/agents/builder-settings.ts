// The builder's own settings, in the factory's Settings tab: how many cards
// each lane works on at once, how long a card may take before a hand-off is
// kept for later, and the model the builder uses (Sonnet unless
// the team picks another, or none for the model for talking). Read again for each job, so a change counts from
// the next one. The same for the whole team, so they are kept in the
// factory's team.env, which git shares (team-file.ts).

import { readGroup, type SettingGroup } from "../settings/setting-groups.ts";
import { PERSONAL_FILE, TEAM_FILE } from "../settings/team-file.ts";
import { MODEL_CHOICES } from "./model-setting.ts";

export const PARALLEL_KEY = "FACTORY_PARALLEL_CARDS";
export const BUILDER_MODEL_KEY = "FACTORY_BUILDER_MODEL";
export const ASK_OVER_KEY = "FACTORY_ASK_OVER_MINUTES";
// A hand-off the builder will likely need longer than this for is kept for
// later, until the team says Build now.
const ASK_OVER_DEFAULT = 60;
const MOST_CARDS = 5;
// Most of a card's time goes to checks and looking at the result; Sonnet
// writes the code about twice as fast as Opus, and the checks catch what it
// gets wrong.
const BUILDER_DEFAULT = "sonnet";

export const builderSettings: SettingGroup = {
  id: "builder",
  name: "Builder",
  about: "How the factory works through the board's cards.",
  file: TEAM_FILE,
  formerly: PERSONAL_FILE,
  usedBy: [],
  fields: [
    {
      key: PARALLEL_KEY,
      label: "Cards at once",
      help: "How many cards the coach and the builder each work on at the same time, each in a working copy of its own.",
      kind: "number",
      default: "1",
      min: 1,
      max: MOST_CARDS,
    },
    {
      key: BUILDER_MODEL_KEY,
      label: "Builder's model",
      help: "The model for building and fixing cards, the work that reaches the product. Sonnet builds about twice as fast as Opus; the checks catch what it gets wrong.",
      kind: "choice",
      default: BUILDER_DEFAULT,
      choices: [
        { value: "", label: "As for talking (AI models)" },
        ...MODEL_CHOICES,
      ],
    },
    {
      key: ASK_OVER_KEY,
      label: "Ask before long cards (minutes)",
      help: "When the builder will likely need longer than this for a handed-off idea, it is kept for later in Explorations until you press Build now. 0 sends every idea straight to To do.",
      kind: "number",
      default: String(ASK_OVER_DEFAULT),
      min: 0,
      max: 1440,
    },
  ],
};

// Cards at once, from 1 to 5; 1 when the file says nothing usable.
export function parallelCards(root: string | null): number {
  if (!root) return 1;
  const value = Number(readGroup(builderSettings, root)[PARALLEL_KEY]);
  return Number.isInteger(value) && value >= 1
    ? Math.min(value, MOST_CARDS)
    : 1;
}

// The builder's model: Sonnet unless the team picked another; none (the
// model for talking) when the team picked "As for talking".
export function builderModel(root: string | null): string | undefined {
  if (!root) return BUILDER_DEFAULT;
  const value = readGroup(builderSettings, root)[BUILDER_MODEL_KEY];
  if (value === undefined) return BUILDER_DEFAULT;
  return value.trim() || undefined;
}

// Minutes of building over which a hand-off is kept for later; 0 never
// keeps one; 60 when the file says nothing usable.
export function askOverMinutes(root: string | null): number {
  if (!root) return ASK_OVER_DEFAULT;
  const said = readGroup(builderSettings, root)[ASK_OVER_KEY];
  const value = Number(said);
  return said !== undefined &&
    said.trim() !== "" &&
    Number.isInteger(value) &&
    value >= 0
    ? value
    : ASK_OVER_DEFAULT;
}
