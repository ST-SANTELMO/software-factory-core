// A card's type, as a chip on the board and as a chip with a menu in its panel: what
// kind of work it is, each with its colour and icon.

import { Bug, Check, ChevronDown, Sparkles, TrendingUp } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { cn } from "@/lib/utils";

export type CardType = "bug" | "feature" | "improvement";

export const TYPES: {
  id: CardType;
  Icon: typeof Bug;
  tint: string;
}[] = [
  { id: "bug", Icon: Bug, tint: "bg-[#fdecec] text-[#b42318]" },
  {
    id: "feature",
    Icon: Sparkles,
    tint: "bg-wash text-wash-foreground",
  },
  {
    id: "improvement",
    Icon: TrendingUp,
    tint: "bg-[#e6f6f3] text-[#0d7a6d]",
  },
];

export function TypeChip({ type }: Readonly<{ type: CardType | null }>) {
  const t = useTranslation().t;
  const shown = TYPES.find((one) => one.id === type);
  if (!shown) return null;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium",
        shown.tint,
      )}
    >
      <shown.Icon className="size-3" aria-hidden />
      {t(`factory.types.${shown.id}`)}
    </span>
  );
}

// The type as one small chip, beside the card's number; a click opens the
// three types to change it (the picked one again takes it away).
export function TypeMenu({
  type,
  onPick,
}: Readonly<{
  type: CardType | null;
  onPick: (type: CardType | null) => void;
}>) {
  const t = useTranslation().t;
  const [open, setOpen] = useState(false);
  const shown = TYPES.find((one) => one.id === type);
  return (
    <span
      className="relative"
      // Escape closes the menu first, not the panel it is in.
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.stopPropagation();
          setOpen(false);
        }
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t("factory.panel.changeType")}
        onClick={() => {
          setOpen((was) => !was);
        }}
        className={cn(
          "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium",
          shown ? shown.tint : "bg-ground text-muted-foreground",
        )}
      >
        {shown && <shown.Icon className="size-3" aria-hidden />}
        {shown ? t(`factory.types.${shown.id}`) : t("factory.panel.setType")}
        <ChevronDown className="size-3 opacity-60" aria-hidden />
      </button>
      {open && (
        <span
          role="menu"
          aria-label={t("factory.types.label")}
          className="absolute top-full left-0 z-10 mt-1 grid min-w-36 gap-0.5 rounded-xl bg-card p-1 shadow-card ring-1 ring-border"
        >
          {TYPES.map(({ id, Icon }) => (
            <button
              key={id}
              type="button"
              role="menuitemradio"
              aria-checked={type === id}
              onClick={() => {
                onPick(type === id ? null : id);
                setOpen(false);
              }}
              className="flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-ground"
            >
              <Icon className="size-3.5" aria-hidden />
              <span className="flex-1">{t(`factory.types.${id}`)}</span>
              {type === id && <Check className="size-3.5" aria-hidden />}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}
