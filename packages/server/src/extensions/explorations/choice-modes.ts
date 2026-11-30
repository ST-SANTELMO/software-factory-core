// How a choice is answered beyond one option: several ticked, each option
// sorted into now, later or not (scope), the options in order, or a number
// on a scale (amount). The part of the plan it decides and the pages its
// facts came from go with it. The kobold sets them up (add_choice,
// change_thing); the team answers on the board, or the kobold records what
// they said (answer_choice).

import {
  ASKED_AREAS,
  CHOICE_MODES,
  SCOPES,
  type Thing,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";

type Choice = Extract<Thing, { kind: "choice" }>;
export type Mode = (typeof CHOICE_MODES)[number];
export type Scope = (typeof SCOPES)[number];
type Area = (typeof ASKED_AREAS)[number];
type Amount = NonNullable<Choice["amount"]>;
type Source = NonNullable<Choice["sources"]>[number];

// What the kobold may set on a choice besides its question and options.
export type ChoiceExtras = {
  area?: string;
  mode?: string;
  amount?: Omit<Amount, "value"> & { value?: number | null };
  sources?: { url: string; title: string; checked?: string }[];
};

// An answer, as a person gives it on the board or the kobold records it.
export type Answer = {
  picked?: string[];
  scope?: Record<string, string>;
  order?: string[];
  value?: number | null;
};

const today = () => new Date().toISOString().slice(0, 10);

function areaOf(area: string | undefined): Area | undefined {
  if (area === undefined) return undefined;
  const found = ASKED_AREAS.find((one) => one === area);
  if (!found)
    throw new Refused(`A choice's area is ${ASKED_AREAS.join(", ")}.`);
  return found;
}

function modeOf(mode: string | undefined): Mode | undefined {
  if (mode === undefined) return undefined;
  const found = CHOICE_MODES.find((one) => one === mode);
  if (!found)
    throw new Refused(`A choice is answered ${CHOICE_MODES.join(", ")}.`);
  return found;
}

function sourcesOf(sources: ChoiceExtras["sources"]): Source[] | undefined {
  if (!sources) return undefined;
  if (sources.length > 6) throw new Refused("At most six sources.");
  return sources.map((one) => {
    if (!/^https?:\/\//.test(one.url))
      throw new Refused(`“${one.url}” is not a web address.`);
    return {
      url: one.url,
      title: one.title.trim() || one.url,
      checked: one.checked ?? today(),
    };
  });
}

function amountOf(
  amount: ChoiceExtras["amount"],
  before: Amount | undefined,
): Amount | undefined {
  if (!amount) return before;
  if (amount.max <= amount.min)
    throw new Refused("An amount's max is above its min.");
  return {
    min: amount.min,
    max: amount.max,
    step: amount.step > 0 ? amount.step : 1,
    unit: amount.unit.trim().slice(0, 20),
    value: amount.value ?? before?.value ?? null,
    ...(amount.marks ? { marks: amount.marks.slice(0, 6) } : {}),
  };
}

// A choice with its extras set (on a new choice, or changed). Changing how
// it is answered clears the answers it had.
export function withExtras(choice: Choice, extras: ChoiceExtras): Choice {
  const next: Choice = { ...choice };
  const area = areaOf(extras.area);
  if (area) next.area = area;
  const mode = modeOf(extras.mode);
  if (mode && mode !== (choice.mode ?? "one")) {
    delete next.picked;
    delete next.scope;
    delete next.order;
    next.chosen = null;
  }
  if (mode === "one") delete next.mode;
  else if (mode) next.mode = mode;
  const amount = amountOf(extras.amount, choice.amount);
  if (amount) next.amount = amount;
  const sources = sourcesOf(extras.sources);
  if (sources) next.sources = sources;
  if (next.mode === "amount" && !next.amount)
    throw new Refused(
      "A choice answered with a number needs its amount: min, max, step and unit.",
    );
  return next;
}

// The letters a choice has, checked: each one of its options.
function letters(choice: Choice, keys: string[]): string[] {
  const known = new Set(choice.options.map((one) => one.key));
  return keys.map((key) => {
    const letter = key.trim().toUpperCase();
    if (!known.has(letter))
      throw new Refused(`${choice.id} has no option ${letter}.`);
    return letter;
  });
}

function scopeOf(choice: Choice, scope: Record<string, string>) {
  const next: Record<string, Scope> = { ...choice.scope };
  for (const [key, value] of Object.entries(scope)) {
    const [letter = ""] = letters(choice, [key]);
    const found = SCOPES.find((one) => one === value);
    if (!found) throw new Refused(`A scope is ${SCOPES.join(", ")}.`);
    next[letter] = found;
  }
  return next;
}

function valueOf(amount: Amount, value: number | null): number | null {
  if (value === null) return null;
  if (value < amount.min || value > amount.max)
    throw new Refused(
      `Pick between ${String(amount.min)} and ${String(amount.max)}.`,
    );
  return value;
}

// Each way of answering: the choice with the answer given, or null when
// the answer has nothing for it.
const ANSWERS: Record<
  Exclude<Mode, "one">,
  (choice: Choice, answer: Answer) => Choice | null
> = {
  several: (choice, { picked }) =>
    picked
      ? {
          ...choice,
          picked: [...new Set(letters(choice, picked))].toSorted((a, b) =>
            a.localeCompare(b),
          ),
        }
      : null,
  scope: (choice, { scope }) =>
    scope ? { ...choice, scope: scopeOf(choice, scope) } : null,
  order: (choice, { order }) => {
    if (!order) return null;
    const keys = letters(choice, order);
    if (new Set(keys).size !== choice.options.length)
      throw new Refused("Put every option in the order, once.");
    return { ...choice, order: keys };
  },
  amount: (choice, { value }) =>
    value !== undefined && choice.amount
      ? {
          ...choice,
          amount: { ...choice.amount, value: valueOf(choice.amount, value) },
        }
      : null,
};

// A choice answered in its own way; refused when the answer does not fit
// how it is answered.
export function answered(choice: Choice, answer: Answer): Choice {
  const mode = choice.mode ?? "one";
  const next = mode === "one" ? null : ANSWERS[mode](choice, answer);
  if (next) return next;
  const how = mode === "one" ? "with one option (choose_option)" : mode;
  throw new Refused(`${choice.id} is answered ${how}: give that.`);
}

const named = (choice: Choice, key: string) =>
  key +
  " (" +
  (choice.options.find((one) => one.key === key)?.name ?? key) +
  ")";

function scopeWords(choice: Choice): string | null {
  const sorted = SCOPES.flatMap((scope) => {
    const keys = Object.entries(choice.scope ?? {})
      .filter(([, value]) => value === scope)
      .map(([key]) => named(choice, key));
    return keys.length > 0 ? [scope + ": " + keys.join(", ")] : [];
  });
  return sorted.length > 0 ? sorted.join("; ") : null;
}

function pickedWords(choice: Choice): string | null {
  if (!choice.picked) return null;
  if (choice.picked.length === 0) return "ticked none";
  return "ticked " + choice.picked.map((key) => named(choice, key)).join(", ");
}

// The answer so far in words, as the kobold reads it and a person tells it;
// null while unanswered.
export function answerWords(choice: Choice): string | null {
  const { amount, order } = choice;
  switch (choice.mode ?? "one") {
    case "several":
      return pickedWords(choice);
    case "scope":
      return scopeWords(choice);
    case "order":
      return order
        ? "in order " + order.map((key) => named(choice, key)).join(" > ")
        : null;
    case "amount":
      return amount && amount.value !== null
        ? `${String(amount.value)} ${amount.unit}`.trim()
        : null;
    default:
      return choice.chosen ? `chose ${choice.chosen}` : null;
  }
}

// How it is answered and the part of the plan it decides, in a line.
function howLine(choice: Choice): string[] {
  const mode = choice.mode ?? "one";
  const said = [
    choice.area ? "area " + choice.area : "",
    mode === "one" ? "" : "answered: " + mode,
  ].filter(Boolean);
  return said.length > 0 ? [`    (${said.join(", ")})`] : [];
}

function scaleLine(choice: Choice): string[] {
  if (!choice.amount) return [];
  const { min, max, step, unit, marks = [] } = choice.amount;
  const told = marks.map((one) => String(one.at) + ": " + one.says);
  const means = told.length > 0 ? "; " + told.join("; ") : "";
  return [
    `    Scale ${String(min)}–${String(max)} ${unit} by ${String(step)}${means}`,
  ];
}

// The extras in the board's short lines: how it is answered, the answer,
// the scale and the sources.
export function extrasLines(choice: Choice): string[] {
  const answer = (choice.mode ?? "one") === "one" ? null : answerWords(choice);
  return [
    ...howLine(choice),
    ...scaleLine(choice),
    ...(answer ? [`    The team's answer: ${answer}`] : []),
    ...(choice.sources ?? []).map(
      (one) => `    Source: ${one.title}, ${one.url} (read ${one.checked})`,
    ),
  ];
}
