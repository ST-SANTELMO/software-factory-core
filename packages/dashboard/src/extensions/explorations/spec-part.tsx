// A part of the spec (product, UI/UX, tech, testing): its heading with how
// far it is, its lines (a click opens what can be done with one,
// plan-line.tsx) and its pictures.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { cn } from "@/lib/utils";

import type { AreaState } from "./area-marks";
import type { useBoardDo } from "./board/frame";
import { PlanLine, type Line } from "./plan-line";
import { SpecPicture } from "./spec-picture";

export const AREAS = ["product", "uiux", "tech", "testing"] as const;
export type Area = (typeof AREAS)[number];
type Card = NonNullable<ExplorationPage["card"]>;
type Act = ReturnType<typeof useBoardDo>;

export const HEADING =
  "scroll-mt-6 text-[13px] font-semibold tracking-wide text-muted-foreground uppercase";

// How far a part is, as the server works it out (card.ts).
export function stateOf(card: Card | null, area: Area): AreaState {
  const lines = card?.[area] ?? [];
  if (lines.length === 0) return "missing";
  if (area === "testing") return "agreed";
  return lines.some((one) => !one.agreed || one.questioned)
    ? "proposed"
    : "agreed";
}

export function SpecPart({
  area,
  card,
  open,
  chosen,
  onChoose,
  act,
}: Readonly<{
  area: Area;
  card: Card | null;
  open: boolean;
  chosen: string | null;
  onChoose: (id: string | null) => void;
  act: Act;
}>) {
  const t = useTranslation().t;
  const lines: Line[] = card?.[area] ?? [];
  const state = stateOf(card, area);
  const pictures = (card?.pictures ?? []).filter((one) => one.area === area);
  const note =
    area === "testing"
      ? t("explore.card.testingNote")
      : t(`explore.card.state.${state}`);
  return (
    <section id={`spec-${area}`} className="grid gap-3">
      <h2 className="flex items-baseline gap-2">
        <span className={HEADING}>{t(`explore.card.areas.${area}`)}</span>
        <span
          className={cn(
            "text-[12px]",
            state === "missing" ? "text-faint" : "text-muted-foreground",
          )}
        >
          {note}
        </span>
      </h2>
      {lines.length === 0 ? (
        <p className="text-[14px] text-faint">
          {area === "testing"
            ? t("explore.card.testingEmpty")
            : t("explore.card.missing")}
        </p>
      ) : (
        <ul className="grid gap-0.5 text-[15px] text-foreground-2">
          {lines.map((line) => (
            <PlanLine
              key={line.id}
              line={line}
              open={open && area !== "testing"}
              chosen={chosen === line.id}
              onChoose={(now) => {
                onChoose(now ? line.id : null);
              }}
              act={act}
            />
          ))}
        </ul>
      )}
      {pictures.map((picture) => (
        <SpecPicture key={picture.title} picture={picture} />
      ))}
    </section>
  );
}
