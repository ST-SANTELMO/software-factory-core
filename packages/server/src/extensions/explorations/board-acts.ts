// What the kobold and the people can do to a board, as one kind of
// request each (the kobold's tools and the page's buttons both come here),
// and what each did, in a line.

import type { Board, Thing } from "@software-factory/core";

import { Refused } from "../../refused.ts";
import {
  agreed,
  linked,
  newId,
  type Option,
  thingOf,
  unlinked,
  withOptions,
  withPoints,
  pointsFor,
  type Point,
  withoutThing,
  withThing,
} from "./board-things.ts";
import {
  type Answer,
  answered,
  answerWords,
  type ChoiceExtras,
  withExtras,
} from "./choice-modes.ts";
import { grouped, inGroup } from "./board-groups.ts";

// A new thing, arrowed from one on the board in the same step, and the
// group it goes under.
type From = { from?: string; label?: string; group?: string };

export type Act =
  | ({ act: "note"; text: string } & From)
  | ({ act: "diagram"; title: string; diagram: string } & From)
  | ({
      act: "choice";
      title: string;
      options: Partial<Option>[];
      recommended?: string;
      points?: Point[];
    } & ChoiceExtras &
      From)
  | ({
      act: "change";
      id: string;
      text?: string;
      title?: string;
      diagram?: string;
      options?: Partial<Option>[];
      removeOptions?: string[];
      recommended?: string;
      // The whole table again: every point, each with its cells.
      points?: Point[];
    } & ChoiceExtras)
  | ({ act: "answer"; id: string } & Answer)
  | { act: "remove"; id: string }
  | { act: "link"; from: string; to: string; label?: string }
  | { act: "unlink"; from: string; to: string }
  | { act: "group"; title: string; ids: string[] }
  | { act: "agree"; id: string; agreed: boolean; variant?: string }
  | { act: "choose"; id: string; option: string | null }
  | { act: "show"; id: string; variant: string }
  | { act: "move"; id: string; x: number; y: number };

type By = Thing["by"];
type Done = { board: Board; said: string };

const fresh = (by: By) => ({ agreed: false, place: null, by });

// A thing added, with its arrow from the thing it follows when one is named
// (an unknown one is said, and the thing is still added).
function added(board: Board, thing: Thing, from: From = {}): Done {
  const next = withThing(board, inGroup(thing, from.group));
  if (!from.from) return { board: next, said: `Added ${thing.id}.` };
  if (!board.things.some((one) => one.id === from.from))
    return {
      board: next,
      said: `Added ${thing.id}; there is no ${from.from} to link it from.`,
    };
  return {
    board: linked(next, from.from, thing.id, from.label?.trim() ?? ""),
    said: `Added ${thing.id}, linked from ${from.from}.`,
  };
}

// The change to a thing's words, its diagram, or a choice's options.
type Change = Extract<Act, { act: "change" }>;

// A choice's options, changed: the ones to take off (not one with a
// prototype), then the ones added or changed.
function choiceOptions(board: Board, options: Option[], act: Change): Option[] {
  const off = act.removeOptions ?? [];
  if (
    board.things.some(
      (one) => one.kind === "prototype" && off.includes(one.key),
    )
  )
    throw new Refused("An option with a prototype stays.");
  return withOptions(
    options.filter((one) => !off.includes(one.key)),
    act.options ?? [],
  );
}

function changed(board: Board, act: Change): Done {
  const thing = thingOf(board, act.id);
  const next: Thing = { ...thing };
  if (next.kind === "note" && act.text) next.text = act.text.trim();
  if (
    (next.kind === "diagram" ||
      next.kind === "choice" ||
      next.kind === "picture" ||
      next.kind === "file") &&
    act.title
  )
    next.title = act.title.trim();
  if (next.kind === "diagram" && act.diagram) next.diagram = act.diagram;
  const now = next.kind === "choice" ? changedChoice(board, next, act) : next;
  return { board: withThing(board, now), said: `Changed ${act.id}.` };
}

// A choice's options, its points (the whole table again, or the cells of
// options still there), the option recommended and its extras.
function changedChoice(
  board: Board,
  next: Extract<Thing, { kind: "choice" }>,
  act: Change,
): Thing {
  next.options = choiceOptions(board, next.options, act);
  const points = act.points
    ? withPoints(next.options, act.points)
    : pointsFor(next.options, next.points ?? []);
  if (points.length > 0) next.points = points;
  else delete next.points;
  const recommended = recommendedOf(next.options, act.recommended);
  if (recommended) next.recommended = recommended;
  else if (!next.options.some((one) => one.key === next.recommended))
    delete next.recommended;
  return withExtras(next, act);
}

function newChoice(
  board: Board,
  act: Extract<Act, { act: "choice" }>,
  by: By,
): Thing {
  const options = withOptions([], act.options);
  const recommended = recommendedOf(options, act.recommended);
  const points = withPoints(options, act.points ?? []);
  return withExtras(
    {
      id: newId(board, "choice"),
      kind: "choice",
      ...fresh(by),
      title: act.title.trim(),
      options,
      ...(points.length > 0 ? { points } : {}),
      chosen: null,
      ...(recommended ? { recommended } : {}),
    },
    act,
  );
}

// The option recommended, by its letter; one the choice has not refused.
function recommendedOf(
  options: Option[],
  key: string | undefined,
): string | undefined {
  const letter = key?.trim().toUpperCase();
  if (!letter) return undefined;
  if (!options.some((one) => one.key === letter))
    throw new Refused(`There is no option ${letter} to recommend.`);
  return letter;
}

// What a person adds themselves (a prototype is made for them, and stays the
// kobold's to take off).
const THEIRS = new Set(["note", "picture", "file", "link", "sketch", "mark"]);

// What a person put on the board is theirs: the kobold may move it, never
// change or remove it.
function theirs(board: Board, act: Act): void {
  if (act.act !== "change" && act.act !== "remove") return;
  const thing = thingOf(board, act.id);
  if (thing.by === "person" && THEIRS.has(thing.kind))
    throw new Refused(
      `${act.id} is the team's own: you may move it, never change or remove it.`,
    );
}

export function applyAct(board: Board, act: Act, by: By): Done {
  if (by === "kobold") theirs(board, act);
  return applied(board, act, by);
}

function applied(board: Board, act: Act, by: By): Done {
  switch (act.act) {
    case "note":
      return added(
        board,
        {
          id: newId(board, "note"),
          kind: "note",
          ...fresh(by),
          text: act.text.trim(),
        },
        act,
      );
    case "diagram":
      return added(
        board,
        {
          id: newId(board, "diagram"),
          kind: "diagram",
          ...fresh(by),
          title: act.title.trim(),
          diagram: act.diagram,
        },
        act,
      );
    case "choice":
      return added(board, newChoice(board, act, by), act);
    case "change":
      return changed(board, act);
    case "remove":
      return { board: withoutThing(board, act.id), said: `Removed ${act.id}.` };
    case "link":
      return {
        board: linked(board, act.from, act.to, act.label?.trim() ?? ""),
        said: `Linked ${act.from} → ${act.to}.`,
      };
    case "unlink":
      return {
        board: unlinked(board, act.from, act.to),
        said: `Unlinked ${act.from} → ${act.to}.`,
      };
    case "agree":
      return agreedAct(board, act);
    case "answer":
      return answerAct(board, act);
    default:
      return placedOrChosen(board, act);
  }
}

function placedOrChosen(
  board: Board,
  act: Extract<Act, { act: "choose" | "move" | "show" | "group" }>,
): Done {
  if (act.act === "group") return grouped(board, act.title, act.ids);
  const thing = thingOf(board, act.id);
  if (act.act === "show") return shown(board, thing, act.variant);
  if (act.act === "move")
    return {
      board: withThing(board, { ...thing, place: { x: act.x, y: act.y } }),
      said: `Moved ${act.id}.`,
    };
  if (thing.kind !== "choice") throw new Refused(`${act.id} is not a choice.`);
  if (act.option && !thing.options.some((one) => one.key === act.option))
    throw new Refused(`${act.id} has no option ${act.option}.`);
  return {
    board: withThing(board, { ...thing, chosen: act.option }),
    said: act.option
      ? `Chose ${act.option} on ${act.id}.`
      : `Took back the choice on ${act.id}.`,
  };
}

// A choice answered in its own way (several, scope, order, amount).
function answerAct(board: Board, act: Extract<Act, { act: "answer" }>): Done {
  const thing = thingOf(board, act.id);
  if (thing.kind !== "choice") throw new Refused(`${act.id} is not a choice.`);
  const next = answered(thing, act);
  return {
    board: withThing(board, next),
    said: `Answered ${act.id}: ${answerWords(next) ?? "nothing yet"}.`,
  };
}

// The prototype agreed to build, or taken back; agreed with a named
// variant, it shows that variant first.
function agreedAct(board: Board, act: Extract<Act, { act: "agree" }>): Done {
  const on = act.variant
    ? shown(board, thingOf(board, act.id), act.variant).board
    : board;
  const named = act.variant ? ` with variant ${act.variant}` : "";
  const now = act.agreed ? "agreed to build" + named : "no longer agreed";
  return {
    board: agreed(on, act.id, act.agreed),
    said: `${act.id} is ${now}.`,
  };
}

// A prototype's variant shown on the board (and agreed with it).
function shown(board: Board, thing: Thing, variant: string): Done {
  if (
    thing.kind !== "prototype" ||
    !thing.variants?.some((one) => one.key === variant)
  )
    throw new Refused(`${thing.id} has no variant ${variant}.`);
  return {
    board: withThing(board, { ...thing, variant }),
    said: `Showing variant ${variant} of ${thing.id}.`,
  };
}

// What a person did, in words the kobold hears with their next message.
export function personWords(act: Act, board: Board): string {
  const name = (id: string) => {
    const thing = board.things.find((one) => one.id === id);
    return thing ? `${thing.kind} ${id}` : id;
  };
  switch (act.act) {
    case "agree":
      return act.agreed
        ? `agreed to build ${name(act.id)}`
        : `took back building ${name(act.id)}`;
    case "choose":
      return act.option
        ? `chose ${act.option} on ${name(act.id)}`
        : `took back the choice on ${name(act.id)}`;
    case "move":
      return `moved ${name(act.id)}`;
    case "show":
      return `looked at variant ${act.variant} of ${name(act.id)}`;
    case "remove":
      return `removed ${act.id}`;
    case "answer":
      return `answered ${name(act.id)}`;
    default:
      return `changed ${act.act === "change" ? name(act.id) : "the board"}`;
  }
}
