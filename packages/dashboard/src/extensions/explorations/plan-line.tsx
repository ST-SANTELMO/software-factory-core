// A line of the plan: its words (a line Doodle proposed says so, with why;
// one the team asked about says that). A click opens what can be done with
// it: Fine (a proposed line), Change (a few words, said to Doodle at once)
// and Ask Doodle. Testing's lines are only shown.

import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type { useBoardDo } from "./board/frame";

export type Line = NonNullable<ExplorationPage["card"]>["product"][number];
type Act = ReturnType<typeof useBoardDo>;

const TAG =
  "ml-1.5 inline-block whitespace-nowrap rounded-md bg-surface px-1.5 py-px text-[11px] font-medium";

export function PlanLine({
  line,
  open,
  chosen,
  onChoose,
  act,
}: Readonly<{
  line: Line;
  open: boolean;
  chosen: boolean;
  onChoose: (now: boolean) => void;
  act: Act;
}>) {
  const words = <LineWords line={line} open={open} />;
  if (!open)
    return <li className="ml-5 list-disc py-0.5 text-[13.5px]">{words}</li>;
  return (
    <li className="-mx-2">
      <button
        type="button"
        aria-expanded={chosen}
        onClick={() => {
          onChoose(!chosen);
        }}
        className={cn(
          "w-full rounded-lg px-2 py-1 text-left text-[13.5px] hover:bg-surface",
          chosen && "bg-surface",
        )}
      >
        {words}
      </button>
      {chosen && (
        <LineActions
          line={line}
          act={act}
          onDone={() => {
            onChoose(false);
          }}
        />
      )}
    </li>
  );
}

function LineActions({
  line,
  act,
  onDone,
}: Readonly<{ line: Line; act: Act; onDone: () => void }>) {
  const t = useTranslation().t;
  const [changing, setChanging] = useState(false);
  const [words, setWords] = useState("");
  const send = (body: Record<string, unknown>) =>
    act("card", { do: body }).then(onDone);
  if (changing)
    return (
      <div className="grid gap-2 px-2 pt-1 pb-2">
        <textarea
          aria-label={t("explore.card.changeLabel")}
          placeholder={t("explore.card.changeLabel")}
          value={words}
          rows={2}
          autoFocus
          onChange={(event) => {
            setWords(event.target.value);
          }}
          className="w-full resize-y rounded-[10px] border border-input bg-card px-3 py-2 text-[14px] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
        />
        <span className="flex gap-2">
          <Button
            size="pill-sm"
            disabled={!words.trim()}
            onClick={() =>
              send({ act: "change", line: line.id, words: words.trim() })
            }
          >
            {t("explore.card.send")}
          </Button>
          <Button
            variant="ghost"
            size="pill-sm"
            onClick={() => {
              setChanging(false);
            }}
          >
            {t("explore.card.cancel")}
          </Button>
        </span>
      </div>
    );
  return (
    <span className="flex flex-wrap gap-2 px-2 pt-1 pb-2">
      {!line.agreed && (
        <Button
          size="pill-sm"
          onClick={() => send({ act: "agree", lines: [line.id] })}
        >
          {t("explore.card.fine")}
        </Button>
      )}
      <Button
        variant="ring"
        size="pill-sm"
        onClick={() => {
          setChanging(true);
        }}
      >
        {t("explore.card.change")}
      </Button>
      {!line.questioned && (
        <Button
          variant="ghost"
          size="pill-sm"
          onClick={() => send({ act: "question", line: line.id })}
        >
          {t("explore.card.ask")}
        </Button>
      )}
    </span>
  );
}

function LineWords({ line, open }: Readonly<{ line: Line; open: boolean }>) {
  const t = useTranslation().t;
  const proposed = open && !line.agreed;
  return (
    <>
      <span className={cn(proposed && "text-muted-foreground")}>
        {line.text}
      </span>
      {proposed && !line.questioned && (
        <span className={cn(TAG, "text-muted-foreground")}>
          {t("explore.card.proposed")}
        </span>
      )}
      {line.questioned && (
        <span className={cn(TAG, "text-blue")}>
          {t("explore.card.questioned")}
        </span>
      )}
      {proposed && line.why && (
        <span className="block text-[12.5px] text-faint">{line.why}</span>
      )}
    </>
  );
}
