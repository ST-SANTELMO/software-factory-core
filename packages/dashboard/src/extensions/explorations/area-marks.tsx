// How far each part of the plan card is (product, UI/UX, tech), as three
// small marks: agreed (green tick), only proposed so far (amber dot), or
// not talked about yet (grey dash). On the card panel and on each
// exploration in the list.

import { Check, Dot, Minus } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export type AreaState = "missing" | "proposed" | "agreed";
export const ASKED = ["product", "uiux", "tech"] as const;

export const AREA_TINT: Record<AreaState, string> = {
  agreed: "bg-[#e3f5ee] text-[#197653]",
  proposed: "bg-[#fdf1d8] text-[#8a5a12]",
  missing: "bg-[#f1f2f5] text-[#6b7285]",
};

const ICON = { agreed: Check, proposed: Dot, missing: Minus };
const DOT: Record<AreaState, string> = {
  agreed: "bg-[#2f9e72]",
  proposed: "bg-[#e0a43a]",
  missing: "bg-[#c5c9d3]",
};

// Compact: one small coloured dot per part, for a tab.
export function AreaMarks({
  areas,
  compact = false,
}: Readonly<{
  areas: Record<(typeof ASKED)[number], AreaState>;
  compact?: boolean;
}>) {
  const t = useTranslation().t;
  return (
    <span className="inline-flex flex-wrap items-center gap-1">
      {ASKED.map((area) => {
        const state = areas[area];
        const Icon = ICON[state];
        if (compact)
          return (
            <span
              key={area}
              title={t(`explore.card.areas.${area}`)}
              className={cn("size-2 rounded-full", DOT[state])}
            />
          );
        return (
          <span
            key={area}
            title={t(`explore.card.state.${state}`)}
            className={cn(
              "inline-flex h-5 items-center gap-0.5 rounded-full pr-2 pl-1 text-[11px] font-medium",
              AREA_TINT[state],
            )}
          >
            <Icon aria-hidden className="size-3" strokeWidth={2.4} />
            {t(`explore.card.areas.${area}`)}
            <span className="sr-only">
              {t("explore.card.stateSr", {
                state: t(`explore.card.state.${state}`),
              })}
            </span>
          </span>
        );
      })}
    </span>
  );
}
