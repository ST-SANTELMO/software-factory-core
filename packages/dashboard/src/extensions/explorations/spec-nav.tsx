// The parts of the spec on its left, to jump to: Product, UI/UX, Tech and
// Testing, each with how far it is, and the decisions. Hidden on a phone.

import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { cn } from "@/lib/utils";

import { AREAS, stateOf } from "./spec-part";

const DOT = {
  agreed: "bg-[#2f9e72]",
  proposed: "bg-[#e0a43a]",
  missing: "bg-[#c5c9d3]",
} as const;

// The page's address is the app's own (#explore/X-1): a jump scrolls, it
// never changes the address.
function jumpTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

const LINK =
  "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13.5px] text-foreground-2 hover:bg-surface";

export function SpecNav({
  card,
  decisions,
}: Readonly<{ card: ExplorationPage["card"]; decisions: boolean }>) {
  const t = useTranslation().t;
  return (
    <nav
      aria-label={t("explore.card.title")}
      className="sticky top-0 hidden w-[200px] flex-none self-start px-3 py-8 md:block"
    >
      {AREAS.map((area) => (
        <button
          key={area}
          type="button"
          className={LINK}
          onClick={() => {
            jumpTo(`spec-${area}`);
          }}
        >
          <span
            aria-hidden
            className={cn("size-2 rounded-full", DOT[stateOf(card, area)])}
          />
          {t(`explore.card.areas.${area}`)}
        </button>
      ))}
      {decisions && (
        <button
          type="button"
          className={cn(LINK, "pl-6")}
          onClick={() => {
            jumpTo("spec-decisions");
          }}
        >
          {t("explore.card.decisions")}
        </button>
      )}
    </nav>
  );
}
