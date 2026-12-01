// The badge on the option Doodle recommends: a small blue pill, the same in
// every way a choice is answered.

import { Sparkles } from "lucide-react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export function RecommendedBadge({
  className,
}: Readonly<{ className?: string }>) {
  const t = useTranslation().t;
  return (
    <span
      title={t("explore.board.recommendsThis")}
      className={cn(
        "inline-flex h-[18px] w-fit flex-none items-center gap-1 rounded-full bg-blue/10 px-1.5 align-middle text-[10.5px] font-medium whitespace-nowrap text-blue",
        className,
      )}
    >
      <Sparkles aria-hidden className="size-2.5 flex-none" />
      {t("explore.board.recommended")}
    </span>
  );
}
