// A line of the plan card: a dot (testing, Doodle's alone), a tick
// (agreed) or a box to tick for agreeing (proposed), its words, why Doodle
// proposes it, and "?" to question it.

import { Check, HelpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Button } from "@/components/ui/button";

export type Line = NonNullable<ExplorationPage["card"]>["product"][number];

export function CardLine({
  line,
  open,
  plain,
  ticked,
  onTick,
  onQuestion,
}: Readonly<{
  line: Line;
  open: boolean;
  // Testing: Doodle's alone, nothing for the team to agree to.
  plain: boolean;
  ticked: boolean;
  onTick: (id: string) => void;
  onQuestion: (id: string) => unknown;
}>) {
  const t = useTranslation().t;
  return (
    <li className="group flex items-start gap-2 text-[12.5px] leading-snug">
      <LineMark
        line={line}
        plain={plain}
        open={open}
        ticked={ticked}
        onTick={onTick}
      />
      <span className="min-w-0 flex-1">
        {!line.agreed && !plain && (
          <span className="mr-1 font-medium text-[#8a5a12] italic">
            {t("explore.card.proposed")}
          </span>
        )}
        {line.text}
        {line.why && !line.agreed && (
          <span className="block text-[11.5px] text-muted-foreground">
            {line.why}
          </span>
        )}
        {line.questioned && (
          <span className="block text-[11.5px] font-medium text-blue">
            {t("explore.card.questioned")}
          </span>
        )}
      </span>
      {open && !line.questioned && (
        <Button
          variant="ghost"
          size="icon-xs"
          aria-label={t("explore.card.question")}
          title={t("explore.card.question")}
          className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100"
          onClick={() => onQuestion(line.id)}
        >
          <HelpCircle aria-hidden />
        </Button>
      )}
    </li>
  );
}

// Before a line: a dot (testing), a tick (agreed), or a box to tick it for
// agreeing (proposed).
function LineMark({
  line,
  plain,
  open,
  ticked,
  onTick,
}: Readonly<{
  line: Line;
  plain: boolean;
  open: boolean;
  ticked: boolean;
  onTick: (id: string) => void;
}>) {
  const t = useTranslation().t;
  if (plain)
    return (
      <span
        aria-hidden
        className="mt-[7px] size-1 flex-none rounded-full bg-faint"
      />
    );
  if (line.agreed)
    return (
      <Check
        aria-label={t("explore.card.agreedLine")}
        className="mt-0.5 size-3.5 flex-none text-[#197653]"
      />
    );
  return (
    <input
      type="checkbox"
      checked={ticked}
      disabled={!open}
      aria-label={t("explore.card.tick")}
      onChange={() => {
        onTick(line.id);
      }}
      className="mt-0.5 size-3.5 flex-none accent-[#12a594]"
    />
  );
}
