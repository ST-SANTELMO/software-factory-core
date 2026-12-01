// The decisions on the spec: each choice the team answered, with the
// answer, its trade-offs side by side (the chosen option tinted) and the
// pages its facts came from, as the issue carries them (card-pictures.ts).

import { ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import type { Thing } from "./board/nodes";

type Choice = Extract<Thing, { kind: "choice" }>;

const answered = (one: Thing): one is Choice =>
  one.kind === "choice" && answerOf(one) !== "";

export function decisionsOf(things: readonly Thing[]): Choice[] {
  return things.filter(answered);
}

function Table({ choice }: Readonly<{ choice: Choice }>) {
  const points = choice.points ?? [];
  if (points.length === 0) return null;
  const tint = (key: string) => key === choice.chosen && "bg-[#e3f5ee]";
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-[12.5px]">
        <thead>
          <tr>
            <th />
            {choice.options.map((option) => (
              <th
                key={option.key}
                className={cn(
                  "border-b border-line-soft px-2 py-1.5 text-left font-semibold",
                  tint(option.key),
                )}
              >
                {option.key} · {option.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {points.map((point) => (
            <tr key={point.label}>
              <th className="border-b border-line-soft py-1.5 pr-2 text-left font-medium text-muted-foreground">
                {point.label}
              </th>
              {choice.options.map((option) => (
                <td
                  key={option.key}
                  className={cn(
                    "border-b border-line-soft px-2 py-1.5",
                    tint(option.key),
                  )}
                >
                  {point.cells[option.key] ?? "—"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function answerOf(choice: Choice): string {
  const name = (key: string) =>
    choice.options.find((one) => one.key === key)?.name ?? key;
  if (choice.chosen) return name(choice.chosen);
  if (choice.amount?.value != null)
    return `${String(choice.amount.value)} ${choice.amount.unit}`.trim();
  if (choice.order?.length) return choice.order.map(name).join(" › ");
  if (choice.picked?.length) return choice.picked.map(name).join(", ");
  return Object.entries(choice.scope ?? {})
    .map(([key, when]) => `${name(key)}: ${when}`)
    .join(", ");
}

export function SpecDecisions({ choices }: Readonly<{ choices: Choice[] }>) {
  const t = useTranslation().t;
  return (
    <div className="grid gap-5">
      {choices.map((choice) => (
        <article key={choice.id} className="grid gap-2">
          <p className="text-[14px]">
            <span className="font-semibold">{choice.title}</span>{" "}
            <span className="text-[#197653]">{answerOf(choice)}</span>
          </p>
          <Table choice={choice} />
          {choice.sources?.map((source) => (
            <a
              key={source.url}
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[12px] text-blue hover:underline"
            >
              <ExternalLink aria-hidden className="size-3" />
              {source.title}
              <span className="text-faint">
                {t("explore.board.checked", { day: source.checked })}
              </span>
            </a>
          ))}
        </article>
      ))}
    </div>
  );
}
