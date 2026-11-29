// The short summary of a hand-off, from the board: the problem, the
// question and what was agreed (the prototype with its variant and the
// changes asked for on it, or the agreed choices without one), and what was
// learned. The spec writer starts from it; the card gets it when no spec
// can be written.

import type { Board, Exploration, PersonaTest } from "@software-factory/core";

export type Made = Extract<Board["things"][number], { kind: "prototype" }>;

// What the team asked to change on the prototype along the way, in order:
// all of it is on its branch, and all of it is to be built.
function changeLines(agreed: Made): string[] {
  const changes = agreed.changes ?? [];
  if (changes.length === 0) return [];
  return [
    "",
    "**Changed along the way** (all of it is on the prototype's branch, and all of it is to be built):",
    ...changes.map((one, at) => `${String(at + 1)}. ${one}`),
  ];
}

// The agreed variant, when the prototype has several: build only that one.
// The variant agreed, when the prototype holds several: it is what was
// agreed (the prototype itself is named after the question).
export function chosenVariant(agreed: Made) {
  const variants = agreed.variants ?? [];
  if (variants.length < 2) return null;
  return variants.find((one) => one.key === agreed.variant) ?? null;
}

function agreedLine(agreed: Made): string {
  const chosen = chosenVariant(agreed) ?? agreed;
  return [`${chosen.key} · ${chosen.name}.`, chosen.difference]
    .filter(Boolean)
    .join(" ");
}

function variantLines(agreed: Made): string[] {
  const variants = agreed.variants ?? [];
  const chosen = chosenVariant(agreed);
  if (!chosen) return [];
  return [
    "",
    `The prototype holds the variants ${variants.map((one) => one.key).join(", ")}, shown by the page address (\`?variant=${chosen.key}\`). Build only ${chosen.key}: leave out the others and the variant switch.`,
  ];
}

export function handoffText(
  exploration: Exploration,
  board: Board,
  agreed: Made | undefined,
  tests: PersonaTest[],
): string {
  const question = board.things.find(
    (one) =>
      one.kind === "choice" && one.options.some((o) => o.key === agreed?.key),
  );
  const learned = [
    ...board.things.flatMap((one) =>
      one.kind === "note" ? [`- ${one.text}`] : [],
    ),
    ...board.things.flatMap((one) =>
      one.agreed && (one.kind === "diagram" || one.kind === "picture")
        ? [`- Agreed ${one.kind}: ${one.title}`]
        : [],
    ),
    ...tests.map((test) => {
      const fine = test.steps.filter((step) => step.asExpected).length;
      return `- Persona test ${test.id}: ${String(fine)} of ${String(test.steps.length)} steps as expected.`;
    }),
  ];
  const what = agreed
    ? [
        `**The question:** ${question?.kind === "choice" ? question.title : "—"}`,
        "",
        `**Agreed:** ${agreedLine(agreed)}`,
        ...variantLines(agreed),
        ...changeLines(agreed),
        "",
        `**The prototype:** on the branch \`${agreed.branch}\`.`,
      ]
    : [
        "**Agreed, without a prototype** (it changes no screen):",
        ...choicesAgreed(board),
      ];
  return [
    `**The problem:** ${exploration.problem}`,
    "",
    ...what,
    ...(learned.length > 0 ? ["", "**What we learned:**", ...learned] : []),
  ].join("\n");
}

// The board's agreed choices, each with the option picked.
function choicesAgreed(board: Board): string[] {
  return board.things.flatMap((one) => {
    if (one.kind !== "choice" || !one.agreed) return [];
    const picked = one.options.find((o) => o.key === one.chosen);
    const answer = picked ? picked.name + "." : "(no option picked)";
    return [`- ${one.title} ${answer}`];
  });
}
