// What a step of the build line is, over the Flow chart: who does it (an
// agent following a skill, or the runner), which extension adds it (and in
// place of which step), what it does, how long it may take, and where it
// goes when it passes or fails.

import { BookOpen, Bot, Cog, Hand, Puzzle, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useRead } from "@/api/query";
import {
  type FlowStep,
  type FlowView,
  skillTextSchema,
} from "@/api/schemas/flow";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { outcomesOf } from "./flow-layout";

const CHIP =
  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] [&_svg]:size-3";

function Lines({ title, items }: Readonly<{ title: string; items: string[] }>) {
  if (items.length === 0) return null;
  return (
    <section className="grid gap-1.5">
      <h4 className="text-xs font-semibold text-muted-foreground">{title}</h4>
      <ul className="grid gap-1">
        {items.map((item) => (
          <li
            key={item}
            className="rounded-md bg-ground px-2 py-1 text-[12.5px]"
          >
            {item}
          </li>
        ))}
      </ul>
    </section>
  );
}

// Where the step goes: the next step when it passes, then each failure.
function useOutcomes(step: FlowStep, view: FlowView): string[] {
  const t = useTranslation().t;
  const fixed = view.line.find((one) => one.id === step.fixes?.step);
  const index = view.line.findIndex((one) => one.id === step.id);
  const next = fixed
    ? fixed.name
    : (view.line[index + 1]?.name ?? t("factory.columns.review"));
  return [
    t("factory.flow.passes", { next }),
    ...outcomesOf(step, view).map((out) =>
      out.to === null
        ? t("factory.flow.asks", { when: out.when })
        : t("factory.flow.goesTo", {
            when: out.when,
            to: out.to,
            count: out.rounds ?? 1,
          }),
    ),
  ];
}

function Chips({ step, from }: Readonly<{ step: FlowStep; from: string }>) {
  const t = useTranslation().t;
  const agent = step.who === "agent";
  return (
    <div className="flex flex-wrap gap-1.5">
      <span
        className={cn(
          CHIP,
          "font-medium",
          agent
            ? "bg-wash text-wash-foreground"
            : "bg-ground text-muted-foreground",
        )}
      >
        {agent ? <Bot aria-hidden /> : <Cog aria-hidden />}
        {t(agent ? "factory.flow.agent" : "factory.flow.runner")}
      </span>
      <span className={cn(CHIP, "bg-ground text-muted-foreground")}>
        <Puzzle aria-hidden />
        {step.replaces
          ? t("factory.flow.addedInstead", {
              extension: from,
              step: step.replaces,
            })
          : t("factory.flow.addedBy", { extension: from })}
      </span>
      {step.fail && (
        <span className={cn(CHIP, "bg-warning/10 text-foreground")}>
          <Hand aria-hidden className="text-warning" />
          {t("factory.flow.canAsk")}
        </span>
      )}
    </div>
  );
}

// The skill the step follows, and what it says when asked: its SKILL.md as
// the factory ships it (or where its words are today).
function SkillBox({ name }: Readonly<{ name: string }>) {
  const t = useTranslation().t;
  const [reading, setReading] = useState(false);
  const { data } = useRead(
    reading ? `/api/kobble/factory/skill?name=${name}` : null,
    skillTextSchema,
  );
  return (
    <section className="grid gap-1.5 rounded-xl bg-wash px-3 py-2.5">
      <p className="flex items-center gap-1.5 font-mono text-[12.5px] font-semibold text-wash-foreground">
        <BookOpen aria-hidden className="size-3.5" />
        {name}
      </p>
      <p className="text-xs text-muted-foreground">
        {t("factory.flow.skillAbout")}
      </p>
      <button
        type="button"
        onClick={() => {
          setReading((was) => !was);
        }}
        className="w-fit text-xs font-medium text-wash-foreground hover:underline"
      >
        {t(reading ? "factory.flow.hideSkill" : "factory.flow.readSkill")}
      </button>
      {reading && data && (
        <div className="grid gap-2 rounded-lg bg-card px-3 py-2.5 text-[12.5px]">
          {data.from && (
            <p className="text-[11.5px] text-muted-foreground">
              {t("factory.flow.skillFrom", { from: data.from })}
            </p>
          )}
          <Markdown text={data.text} />
        </div>
      )}
    </section>
  );
}

export function FlowStepPanel({
  step,
  view,
  from,
  onClose,
}: Readonly<{
  step: FlowStep;
  view: FlowView;
  from: string;
  onClose: () => void;
}>) {
  const t = useTranslation().t;
  const outcomes = useOutcomes(step, view);
  return (
    <aside className="absolute top-14 right-3 bottom-3 z-20 grid w-[440px] max-w-[calc(100%-24px)] content-start gap-4 overflow-y-auto rounded-2xl border border-border-soft bg-card p-5 shadow-xl">
      <button
        type="button"
        aria-label={t("factory.flow.close")}
        onClick={onClose}
        className="absolute top-3.5 right-3.5 grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-ground"
      >
        <X aria-hidden className="size-4" />
      </button>
      <div className="grid gap-2">
        <h3 className="pr-8 text-base font-semibold">{step.name}</h3>
        <Chips step={step} from={from} />
        <p className="text-[13.5px] text-muted-foreground">{step.about}</p>
      </div>
      {step.skill && <SkillBox key={step.skill} name={step.skill} />}
      <Lines title={t("factory.flow.outcomes")} items={outcomes} />
      <Lines
        title={t("factory.flow.limit")}
        items={step.limit ? [step.limit] : []}
      />
      <Lines title={t("factory.flow.does")} items={step.does} />
    </aside>
  );
}
