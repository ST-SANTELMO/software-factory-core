// The Plan button in the top bar, with a dot per part of the plan (product,
// UI/UX, tech) for how far it is. It opens the spec over the whole page
// (spec-view.tsx): what the builder will get, written by Doodle while the
// team talks.

import { ClipboardList } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";

import { AreaMarks } from "./area-marks";
import { stateOf } from "./spec-part";
import { SpecView } from "./spec-view";

function areasOfCard(card: ExplorationPage["card"]) {
  return {
    product: stateOf(card, "product"),
    uiux: stateOf(card, "uiux"),
    tech: stateOf(card, "tech"),
  };
}

// The Plan button and its spec.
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
        <SpecView
          page={page}
          onClose={() => {
            setOpen(false);
          }}
        />
      )}
    </>
  );
}
