// The plan so far, in a popup like Bolt's fix plan: what the builder will
// get, written by Doodle while the team talks, in four parts (product,
// UI/UX, tech, testing). It opens from a small Plan button in the top bar,
// with a dot per part for how far it is. A click on a line opens what can
// be done with it: Fine (a line Doodle proposed), Change (said to Doodle
// at once), Ask Doodle. Looks right agrees to everything Doodle proposed.
// Testing is Doodle's alone: shown, nothing to do with it.

import { ClipboardList } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

import { AreaMarks, type AreaState } from "./area-marks";
import { useBoardDo } from "./board/frame";
import { spanWords } from "./later-row";
import { PlanLine, type Line } from "./plan-line";

type Card = NonNullable<ExplorationPage["card"]>;
const AREAS = ["product", "uiux", "tech", "testing"] as const;
type Area = (typeof AREAS)[number];

const SECTION =
  "text-[12px] font-semibold tracking-wide text-muted-foreground uppercase";

// How far a part is, as the server works it out (card.ts).
function stateOf(card: Card | null, area: Area): AreaState {
  const lines = card?.[area] ?? [];
  if (lines.length === 0) return "missing";
  if (area === "testing") return "agreed";
  return lines.some((one) => !one.agreed || one.questioned)
    ? "proposed"
    : "agreed";
}

function areasOfCard(card: Card | null) {
  return {
    product: stateOf(card, "product"),
    uiux: stateOf(card, "uiux"),
    tech: stateOf(card, "tech"),
  };
}

// The Plan button and its popup.
export function PlanButton({ page }: Readonly<{ page: ExplorationPage }>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ring"
        size="pill-sm"
        onClick={() => {
          setOpen(true);
        }}
      >
        <ClipboardList aria-hidden />
        {t("explore.card.open")}
        <AreaMarks areas={areasOfCard(page.card)} compact />
      </Button>
      {open && (
        <PlanDialog
          page={page}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function PlanDialog({
  page,
  onClose,
}: Readonly<{ page: ExplorationPage; onClose: () => void }>) {
  const t = useTranslation().t;
  const { card } = page;
  const act = useBoardDo(page.exploration.id);
  const [chosen, choose] = useState<string | null>(null);
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  const proposed = (["product", "uiux", "tech"] as const)
    .flatMap((area) => card?.[area] ?? [])
    .filter((one) => !one.agreed)
    .map((one) => one.id);
  return (
    <Dialog
      open
      onOpenChange={(now) => {
        if (!now) onClose();
      }}
    >
      <DialogContent className="max-h-[85vh] gap-4 overflow-y-auto rounded-[20px] sm:max-w-[560px]">
        <DialogTitle className="flex items-center gap-2 text-[17px]">
          <ClipboardList aria-hidden className="size-[18px]" />
          {t("explore.card.title")}
        </DialogTitle>
        <DialogDescription className="text-[13.5px] text-foreground-2">
          {t("explore.card.about")}
        </DialogDescription>
        <div className="grid gap-3.5 rounded-xl border border-line-soft px-4 py-3.5 text-[14px] leading-snug">
          {AREAS.map((area) => (
            <Part
              key={area}
              area={area}
              lines={card?.[area] ?? []}
              state={stateOf(card, area)}
              open={open && area !== "testing"}
              chosen={chosen}
              onChoose={choose}
              act={act}
            />
          ))}
        </div>
        <div className="sticky -bottom-6 -mx-6 -mb-6 flex flex-wrap items-center gap-2.5 border-t border-line-soft bg-card px-6 py-4">
          <span className="text-[12.5px] text-muted-foreground">
            {card?.estimate
              ? t("explore.card.estimate", {
                  span: spanWords(card.estimate, t),
                })
              : t("explore.card.noEstimate")}
          </span>
          <span className="ml-auto flex gap-2">
            {open && proposed.length > 0 && (
              <Button
                size="pill"
                onClick={() =>
                  act("card", { do: { act: "agree", lines: proposed } })
                }
              >
                {t("explore.card.looksRight")}
              </Button>
            )}
            <Button variant="ghost" size="pill" onClick={onClose}>
              {t("explore.card.close")}
            </Button>
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

type Act = ReturnType<typeof useBoardDo>;

function Part({
  area,
  lines,
  state,
  open,
  chosen,
  onChoose,
  act,
}: Readonly<{
  area: Area;
  lines: Line[];
  state: AreaState;
  open: boolean;
  chosen: string | null;
  onChoose: (id: string | null) => void;
  act: Act;
}>) {
  const t = useTranslation().t;
  const note =
    area === "testing"
      ? t("explore.card.testingNote")
      : t(`explore.card.state.${state}`);
  return (
    <section className="grid gap-1">
      <h3 className="flex items-baseline gap-2">
        <span className={SECTION}>{t(`explore.card.areas.${area}`)}</span>
        <span
          className={cn(
            "text-[12px]",
            state === "missing" ? "text-faint" : "text-muted-foreground",
          )}
        >
          {note}
        </span>
      </h3>
      {lines.length === 0 ? (
        <p className="text-[13px] text-faint">
          {area === "testing"
            ? t("explore.card.testingEmpty")
            : t("explore.card.missing")}
        </p>
      ) : (
        <ul className="grid gap-0.5 text-foreground-2">
          {lines.map((line) => (
            <PlanLine
              key={line.id}
              line={line}
              open={open}
              chosen={chosen === line.id}
              onChoose={(now) => {
                onChoose(now ? line.id : null);
              }}
              act={act}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
