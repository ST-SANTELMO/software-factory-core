// On a prototype's bar: Build this, to agree it is the one the team builds
// (with the variant shown); once agreed, a green To build (a click takes it
// back). Only a prototype is agreed: the plan says the rest.

import { Check } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

import { useBoardDo } from "./frame";
import type { ThingData } from "./nodes";

export function BuildThis({
  data,
  variant,
}: Readonly<{ data: ThingData; variant: string }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  if (thing.kind !== "prototype") return null;
  const open = ["waiting", "exploring"].includes(page.exploration.status);
  if (!open && !thing.agreed) return null;
  return (
    <button
      type="button"
      aria-pressed={thing.agreed}
      disabled={!open}
      title={
        thing.agreed
          ? t("explore.board.toBuildHint")
          : t("explore.board.buildHint")
      }
      onClick={() => {
        void act("board", {
          do: {
            act: "agree",
            id: thing.id,
            agreed: !thing.agreed,
            ...(variant && !thing.agreed ? { variant } : {}),
          },
        });
      }}
      className={cn(
        "nodrag inline-flex h-5 flex-none items-center gap-1 rounded-full px-2 text-[11px] font-medium",
        thing.agreed
          ? "bg-[#e3f5ee] text-[#197653]"
          : "text-muted-foreground shadow-[inset_0_0_0_1px_var(--line-soft)] hover:text-foreground",
      )}
    >
      {thing.agreed && <Check aria-hidden className="size-3" />}
      {thing.agreed ? t("explore.board.toBuild") : t("explore.board.build")}
    </button>
  );
}
