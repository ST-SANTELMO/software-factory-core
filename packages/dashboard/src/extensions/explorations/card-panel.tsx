// The plan card beside the board: what the builder will get, written by
// Doodle while the team talks, in four parts (product, UI/UX, tech,
// testing). An agreed line has a tick; a proposed one says so, with why,
// and can be ticked and agreed to (several at once); any line can be
// questioned ("?"), and Doodle takes it up with the next words. Under it,
// the estimate. It folds away into a small pill at the board's corner;
// whether it is open is remembered on this computer.

import type { TFunction } from "i18next";
import { Check, ClipboardList, X } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { AREA_TINT, AreaMarks, type AreaState } from "./area-marks";
import { useBoardDo } from "./board/frame";
import { CardLine, type Line } from "./card-line";
import { spanWords } from "./later-row";

type Card = NonNullable<ExplorationPage["card"]>;
const AREAS = ["product", "uiux", "tech", "testing"] as const;
type Area = (typeof AREAS)[number];

const KEPT = "kobble.card-open";

function keptOpen(): boolean {
  try {
    return localStorage.getItem(KEPT) !== "no";
  } catch {
    return true;
  }
}

function keepOpen(open: boolean): void {
  try {
    localStorage.setItem(KEPT, open ? "yes" : "no");
  } catch {
    // Not kept: it opens again next time.
  }
}

// How far a part is, as the server works it out (card.ts).
function stateOf(card: Card | null, area: Area): AreaState {
  const lines = card?.[area] ?? [];
  if (lines.length === 0) return "missing";
  if (area === "testing") return "agreed";
  return lines.some((one) => !one.agreed || one.questioned)
    ? "proposed"
    : "agreed";
}

export function CardPanel({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(keptOpen);
  const { card } = page;
  const areas = {
    product: stateOf(card, "product"),
    uiux: stateOf(card, "uiux"),
    tech: stateOf(card, "tech"),
  };
  const toggle = (now: boolean) => {
    keepOpen(now);
    setOpen(now);
  };
  if (!open)
    return (
      <button
        type="button"
        onClick={() => {
          toggle(true);
        }}
        className="absolute top-4 right-4 z-10 inline-flex items-center gap-2 rounded-full bg-card px-3 py-1.5 text-xs font-medium shadow-card"
      >
        <ClipboardList aria-hidden className="size-3.5" />
        {t("explore.card.title")}
        <AreaMarks areas={areas} />
      </button>
    );
  return (
    <section
      aria-label={t("explore.card.title")}
      className="absolute top-4 right-4 bottom-4 z-10 flex w-[21rem] max-w-[calc(100%-2rem)] flex-col rounded-xl bg-card shadow-card"
    >
      <header className="flex items-center gap-2 border-b border-border px-4 py-3">
        <ClipboardList aria-hidden className="size-4" />
        <h2 className="flex-1 text-sm font-semibold">
          {t("explore.card.title")}
        </h2>
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t("explore.card.fold")}
          onClick={() => {
            toggle(false);
          }}
        >
          <X aria-hidden />
        </Button>
      </header>
      <div className="px-4 pt-3">
        <AreaMarks areas={areas} />
      </div>
      <CardBody page={page} card={card} />
    </section>
  );
}

function CardBody({
  page,
  card,
}: Readonly<{ page: ExplorationPage; card: Card | null }>) {
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const [ticked, setTicked] = useState<string[]>([]);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const tick = (id: string) => {
    setTicked((now) =>
      now.includes(id) ? now.filter((one) => one !== id) : [...now, id],
    );
  };
  const question = (line: string) =>
    act("card", { do: { act: "question", line } });
  const agree = async () => {
    await act("card", { do: { act: "agree", lines: ticked } });
    setTicked([]);
  };
  return (
    <>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
        {AREAS.map((area) => (
          <AreaPart
            key={area}
            area={area}
            lines={card?.[area] ?? []}
            state={stateOf(card, area)}
            open={open}
            ticked={ticked}
            onTick={tick}
            onQuestion={question}
          />
        ))}
      </div>
      <footer className="grid gap-2 border-t border-border px-4 py-3 text-xs text-muted-foreground">
        <EstimateLine card={card} t={t} />
        {open && ticked.length > 0 && (
          <Button size="pill-sm" onClick={agree}>
            <Check aria-hidden />
            {t("explore.card.agree", { count: ticked.length })}
          </Button>
        )}
      </footer>
    </>
  );
}

function EstimateLine({
  card,
  t,
}: Readonly<{ card: Card | null; t: TFunction }>) {
  if (!card?.estimate) return <span>{t("explore.card.noEstimate")}</span>;
  const parts = card.parts?.length ?? 0;
  return (
    <span>
      {t("explore.card.estimate", { span: spanWords(card.estimate, t) })}
      {parts > 0 && (
        <span className="ml-1">
          {t("explore.card.parts", { count: parts })}
        </span>
      )}
    </span>
  );
}

function AreaPart({
  area,
  lines,
  state,
  open,
  ticked,
  onTick,
  onQuestion,
}: Readonly<{
  area: Area;
  lines: Line[];
  state: AreaState;
  open: boolean;
  ticked: string[];
  onTick: (id: string) => void;
  onQuestion: (id: string) => unknown;
}>) {
  const t = useTranslation().t;
  const note =
    area === "testing"
      ? t("explore.card.testingNote")
      : t(`explore.card.state.${state}`);
  return (
    <div className="mb-4 last:mb-0">
      <h3 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold">
        {t(`explore.card.areas.${area}`)}
        <span
          className={cn(
            "rounded-full px-2 py-px text-[11px] font-medium",
            area === "testing" ? AREA_TINT.missing : AREA_TINT[state],
          )}
        >
          {note}
        </span>
      </h3>
      {lines.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {area === "testing"
            ? t("explore.card.testingEmpty")
            : t("explore.card.missing")}
        </p>
      ) : (
        <ul className="grid gap-1.5">
          {lines.map((line) => (
            <CardLine
              key={line.id}
              line={line}
              open={open && area !== "testing"}
              plain={area === "testing"}
              ticked={ticked.includes(line.id)}
              onTick={onTick}
              onQuestion={onQuestion}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
