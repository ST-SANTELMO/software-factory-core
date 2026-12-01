// The pictures on the plan card, and what goes into the spec beside the
// lines: each part of the plan (product, UI/UX, tech) can carry up to three
// Mermaid diagrams the kobold draws (the customer's journey, how the screens
// connect, which parts talk to which, what happens in order). They are drawn
// in the spec view and go into the issue as Mermaid blocks, which GitHub
// draws too. The choices the team decided go with them, each with its
// trade-offs as a table and its sources, so the builder sees why.

import {
  type Board,
  MOST_PICTURES_PER_AREA,
  type PlanCard,
  type PlanPicture,
  type Thing,
} from "@software-factory/core";

import { Refused } from "../../refused.ts";
import { answerWords } from "./choice-modes.ts";

type Area = PlanPicture["area"];
type Choice = Extract<Thing, { kind: "choice" }>;

// The kinds of Mermaid diagram GitHub draws that explain a plan.
const KINDS =
  /^(flowchart|graph|sequenceDiagram|erDiagram|stateDiagram(-v2)?|journey|classDiagram|timeline|mindmap)\b/;

function checked(diagram: string): string {
  const text = diagram.trim();
  if (!KINDS.test(text))
    throw new Refused(
      "A picture is a Mermaid diagram: flowchart, sequenceDiagram, erDiagram, stateDiagram-v2, journey, classDiagram, timeline or mindmap.",
    );
  if (text.includes("```"))
    throw new Refused("A picture is the diagram alone, without ``` around it.");
  return text;
}

// A picture drawn, changed (the same title in the same part) or taken off
// (no diagram).
export function withPicture(
  card: PlanCard,
  area: Area,
  title: string,
  diagram: string,
): PlanCard {
  const name = title.trim();
  if (!name) throw new Refused("A picture needs a title.");
  const others = (card.pictures ?? []).filter(
    (one) => !(one.area === area && one.title === name),
  );
  if (!diagram.trim()) return { ...card, pictures: others };
  const fresh = { area, title: name, diagram: checked(diagram) };
  const at = (card.pictures ?? []).findIndex(
    (one) => one.area === area && one.title === name,
  );
  if (
    at < 0 &&
    others.filter((one) => one.area === area).length >= MOST_PICTURES_PER_AREA
  )
    throw new Refused(
      `A part of the plan has at most ${String(MOST_PICTURES_PER_AREA)} pictures: change one instead.`,
    );
  const pictures = [...(card.pictures ?? [])];
  if (at < 0) pictures.push(fresh);
  else pictures[at] = fresh;
  return { ...card, pictures };
}

export const picturesOf = (card: PlanCard, area: string) =>
  (card.pictures ?? []).filter((one) => one.area === area);

// A part's pictures, as the kobold reads the card.
export function picturesLine(card: PlanCard, area: Area): string[] {
  const titles = picturesOf(card, area).map((one) => `“${one.title}”`);
  if (titles.length > 0) return [`  pictures: ${titles.join(", ")}`];
  return card[area].length >= 2
    ? ["  no picture yet: draw one (picture_card) to explain it"]
    : [];
}

// A part's pictures, as the spec carries them.
export function picturesSpec(card: PlanCard, area: string): string[] {
  return picturesOf(card, area).flatMap((one) => [
    "",
    `**${one.title}**`,
    "",
    "```mermaid",
    one.diagram,
    "```",
  ]);
}

const cell = (words: string) => words.replace(/\|/g, "\\|").replace(/\n/g, " ");

// A decided choice: its question, the answer, the trade-offs (the chosen
// option marked) and where its facts came from.
function decisionSpec(choice: Choice): string[] {
  const chosen = (key: string) => key === choice.chosen;
  const head = choice.options.map(
    (o) => `${o.key} · ${cell(o.name)}${chosen(o.key) ? " ✓" : ""}`,
  );
  const rows = (choice.points ?? []).map(
    (point) =>
      `| ${cell(point.label)} | ${choice.options.map((o) => cell(point.cells[o.key] ?? "—")).join(" | ")} |`,
  );
  const table =
    rows.length > 0
      ? [
          "",
          `| | ${head.join(" | ")} |`,
          `|---|${head.map(() => "---").join("|")}|`,
          ...rows,
        ]
      : [];
  const sources = (choice.sources ?? []).map(
    (one) => `- [${one.title}](${one.url}) (read ${one.checked})`,
  );
  const answer = choice.chosen
    ? (choice.options.find((o) => chosen(o.key))?.name ?? choice.chosen)
    : (answerWords(choice) ?? "");
  return [
    "",
    `**${choice.title}** ${answer}`,
    ...table,
    ...(sources.length > 0 ? ["", ...sources] : []),
  ];
}

// The choices the team decided on the board, for the spec.
export function decisionsSpec(board: Board | undefined): string[] {
  const decided = (board?.things ?? []).filter(
    (one): one is Choice =>
      one.kind === "choice" &&
      (one.chosen !== null || answerWords(one) !== null),
  );
  if (decided.length === 0) return [];
  return ["### Decisions", ...decided.flatMap(decisionSpec), ""];
}
