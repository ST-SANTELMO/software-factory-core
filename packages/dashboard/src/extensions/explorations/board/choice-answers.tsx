// A choice answered in its own way: tick several options, sort each into
// now, later or not, put them in order, or pick a number on a scale (with
// what a few values mean). Each answer is kept on the board as it is given;
// "Tell Doodle" says it in the conversation once the person is done. Under
// any choice: the part of the plan it decides and the pages its facts came
// from, with the day they were read.

import { ArrowDown, ArrowUp, ExternalLink, MessageSquare } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { ThingNode } from "./nodes";

type Choice = Extract<ThingNode["data"]["thing"], { kind: "choice" }>;
type Option = Choice["options"][number];
type Act = (path: string, body: Record<string, unknown>) => Promise<unknown>;
const SCOPES = ["now", "later", "not"] as const;

const ON = "bg-[#e3f5ee] shadow-[inset_0_0_0_1.5px_#12a594]";

// The option's cells of the choice's table, in one short line.
function cellsOf(choice: Choice, key: string): string {
  return (choice.points ?? [])
    .map((point) => `${point.label}: ${point.cells[key] ?? "—"}`)
    .join(" · ");
}

function answeredYet(choice: Choice): boolean {
  switch (choice.mode) {
    case "several":
      return choice.picked !== undefined;
    case "scope":
      return Object.keys(choice.scope ?? {}).length > 0;
    case "order":
      return choice.order !== undefined;
    case "amount":
      return (choice.amount?.value ?? null) !== null;
    default:
      return false;
  }
}

export function ChoiceAnswer({
  thing,
  act,
}: Readonly<{ thing: Choice; act: Act }>) {
  const t = useTranslation().t;
  // The answer last told: Tell Doodle shows again once it changes.
  const given = JSON.stringify([
    thing.picked,
    thing.scope,
    thing.order,
    thing.amount?.value,
  ]);
  const [told, setTold] = useState<string | null>(null);
  const answer = (given: Record<string, unknown>) =>
    act("board", { do: { act: "answer", id: thing.id, ...given } });
  return (
    <div className="nodrag grid gap-1.5">
      {thing.mode === "several" && <Several thing={thing} answer={answer} />}
      {thing.mode === "scope" && <Scoped thing={thing} answer={answer} />}
      {thing.mode === "order" && <Ordered thing={thing} answer={answer} />}
      {thing.mode === "amount" && <Amount thing={thing} answer={answer} />}
      {answeredYet(thing) && told !== given && (
        <Button
          variant="ring"
          size="pill-sm"
          className="justify-self-start"
          onClick={async () => {
            await act("board", { do: { act: "tell", id: thing.id } });
            setTold(given);
          }}
        >
          <MessageSquare aria-hidden />
          {t("explore.board.tellDoodle")}
        </Button>
      )}
    </div>
  );
}

function OptionWords({
  thing,
  option,
}: Readonly<{ thing: Choice; option: Option }>) {
  const t = useTranslation().t;
  const cells = cellsOf(thing, option.key);
  return (
    <span className="grid min-w-0 flex-1 text-left">
      <span className="font-medium">
        <span className="mr-1.5 text-[11px] font-semibold text-wash-foreground">
          {option.key}
        </span>
        {option.name}
        {thing.recommended === option.key && (
          <span className="ml-1.5 text-[11px] font-medium text-wash-foreground">
            {t("explore.board.recommended")}
          </span>
        )}
      </span>
      {option.difference && (
        <span className="text-[11.5px] text-muted-foreground">
          {option.difference}
        </span>
      )}
      {cells && <span className="text-[11.5px] text-faint">{cells}</span>}
    </span>
  );
}

type Answer = (given: Record<string, unknown>) => Promise<unknown>;

function Several({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const picked = thing.picked ?? [];
  return thing.options.map((option) => {
    const on = picked.includes(option.key);
    return (
      <label
        key={option.key}
        className={cn(
          "flex cursor-pointer items-start gap-2 rounded-[10px] px-2 py-[7px]",
          on ? ON : "bg-ground",
        )}
      >
        <input
          type="checkbox"
          checked={on}
          onChange={() => {
            void answer({
              picked: on
                ? picked.filter((one) => one !== option.key)
                : [...picked, option.key],
            });
          }}
          className="mt-0.5 size-3.5 flex-none accent-[#12a594]"
        />
        <OptionWords thing={thing} option={option} />
      </label>
    );
  });
}

function Scoped({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const t = useTranslation().t;
  return thing.options.map((option) => (
    <div
      key={option.key}
      className="flex items-start gap-2 rounded-[10px] bg-ground px-2 py-[7px]"
    >
      <OptionWords thing={thing} option={option} />
      <span
        role="group"
        aria-label={option.name}
        className="inline-flex flex-none overflow-hidden rounded-md shadow-[inset_0_0_0_1px_var(--line-soft)]"
      >
        {SCOPES.map((scope) => {
          const on = thing.scope?.[option.key] === scope;
          return (
            <button
              key={scope}
              type="button"
              aria-pressed={on}
              onClick={() => {
                void answer({ scope: { [option.key]: scope } });
              }}
              className={cn(
                "px-2 py-1 text-[11px] font-medium",
                on ? "bg-[#12a594] text-white" : "text-muted-foreground",
              )}
            >
              {t(`explore.board.scope.${scope}`)}
            </button>
          );
        })}
      </span>
    </div>
  ));
}

function Ordered({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const t = useTranslation().t;
  const order = thing.order ?? thing.options.map((one) => one.key);
  const move = (at: number, by: number) => {
    const next = [...order];
    const [moved] = next.splice(at, 1);
    if (moved) next.splice(at + by, 0, moved);
    void answer({ order: next });
  };
  return order.map((key, at) => {
    const option = thing.options.find((one) => one.key === key);
    if (!option) return null;
    return (
      <div
        key={key}
        className="flex items-start gap-2 rounded-[10px] bg-ground px-2 py-[7px]"
      >
        <span className="grid size-5 flex-none place-items-center rounded-md bg-card text-[11px] font-semibold">
          {at + 1}
        </span>
        <OptionWords thing={thing} option={option} />
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={at === 0}
          aria-label={t("explore.board.moveUp", { name: option.name })}
          onClick={() => {
            move(at, -1);
          }}
        >
          <ArrowUp aria-hidden />
        </Button>
        <Button
          variant="ghost"
          size="icon-xs"
          disabled={at === order.length - 1}
          aria-label={t("explore.board.moveDown", { name: option.name })}
          onClick={() => {
            move(at, 1);
          }}
        >
          <ArrowDown aria-hidden />
        </Button>
      </div>
    );
  });
}

function Amount({
  thing,
  answer,
}: Readonly<{ thing: Choice; answer: Answer }>) {
  const t = useTranslation().t;
  const scale = thing.amount;
  const [value, setValue] = useState<number | null>(scale?.value ?? null);
  if (!scale) return null;
  const shown = value ?? scale.min;
  const give = () => {
    if (shown !== scale.value) void answer({ value: shown });
  };
  return (
    <div className="grid gap-2 rounded-[10px] bg-ground px-3 py-2.5">
      <span className="text-lg font-semibold">
        {value === null
          ? t("explore.board.pickAmount")
          : t("explore.board.amount", { value: shown, unit: scale.unit })}
      </span>
      <input
        type="range"
        min={scale.min}
        max={scale.max}
        step={scale.step}
        value={shown}
        aria-label={thing.title}
        onChange={(event) => {
          setValue(Number(event.target.value));
        }}
        onPointerUp={give}
        onKeyUp={give}
        className="w-full accent-[#12a594]"
      />
      {scale.marks && scale.marks.length > 0 && (
        <ul className="grid gap-0.5 text-[11.5px] text-muted-foreground">
          {scale.marks.map((mark) => (
            <li key={mark.at}>
              <span className="font-medium text-foreground">
                {t("explore.board.amount", {
                  value: mark.at,
                  unit: scale.unit,
                })}
              </span>
              <span className="ml-1">{mark.says}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

// The part of the plan the choice decides, and its sources.
export function ChoiceFoot({ thing }: Readonly<{ thing: Choice }>) {
  const t = useTranslation().t;
  if (!thing.area && !thing.sources?.length) return null;
  return (
    <div className="nodrag grid gap-1 pt-1 text-[11.5px]">
      {thing.area && (
        <span className="text-faint">
          {t("explore.board.decides", {
            area: t(`explore.card.areas.${thing.area}`),
          })}
        </span>
      )}
      {thing.sources?.map((source) => (
        <a
          key={source.url}
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex min-w-0 items-center gap-1 text-blue hover:underline"
        >
          <ExternalLink aria-hidden className="size-3 flex-none" />
          <span className="truncate">{source.title}</span>
          <span className="flex-none text-faint">
            {t("explore.board.checked", { day: source.checked })}
          </span>
        </a>
      ))}
    </div>
  );
}
