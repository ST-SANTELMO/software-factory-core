// The sidebar's "Your kobolds": each kobold's face, name and a live line of
// what it does; Tinker under Doodle, only while it works.

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { KoboldHead } from "@/components/kobold-face";
import { GroupLabel } from "@/components/layout/team-pages";
import { openTeam } from "@/lib/meet";
import { useDemoNow } from "@/extensions/factory/prototype-demo";
import { VARIANT } from "@/extensions/factory/prototype-switch";
import { type Now, shownInGroup } from "@/lib/meet-view";
import { TEAM, type TeamId } from "@/lib/kobolds";
import { cn } from "@/lib/utils";

// Prototype, variant B: a calm status in plain words under each name, which
// changes only when a job starts or stops (never with each step of it), and
// every row, Tinker's too, is always there.
function calmOf(id: TeamId, line: string | undefined): string {
  if (line === undefined) return "Resting";
  switch (id) {
    case "builder": {
      const number = /#(\d+)/.exec(line)?.[1];
      return number ? `Building #${number}` : "Building a card";
    }
    case "maker":
      return "Making a prototype";
    case "explorer":
      return "Exploring an idea";
    case "tester":
      return "Testing with a persona";
    case "sorter":
      return "Sorting signals";
    default:
      return "Answering a question";
  }
}

// The words fade out and the next ones fade in, instead of jumping.
function Fading({ text }: Readonly<{ text: string }>) {
  const [shown, setShown] = useState(text);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    if (text === shown) return;
    setVisible(false);
    const swap = setTimeout(() => {
      setShown(text);
      setVisible(true);
    }, 180);
    return () => {
      clearTimeout(swap);
    };
  }, [text, shown]);
  return (
    <span
      className={cn(
        "truncate text-[11px] text-sidebar-muted transition-opacity duration-200 ease-out",
        visible ? "opacity-100" : "opacity-0",
      )}
    >
      {shown}
    </span>
  );
}

export function KoboldGroup({
  now: real,
  onGo,
}: Readonly<{ now: Now; onGo?: () => void }>) {
  const t = useTranslation().t;
  const calm = VARIANT === "B";
  // With the made-up board, the made-up work shows too (prototype).
  const made = useDemoNow();
  const now: Now = calm ? { ...real, ...made } : real;
  return (
    <nav aria-label={t("meet.title")} className="grid gap-px pt-4">
      <GroupLabel>{t("meet.title")}</GroupLabel>
      {(calm ? TEAM : shownInGroup(now)).map((member) => {
        const line = now[member.id];
        const helper = member.id === "maker";
        return (
          <button
            key={member.id}
            type="button"
            title={t("meet.meet")}
            onClick={() => {
              onGo?.();
              openTeam(member.id);
            }}
            className={cn(
              "flex min-w-0 cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-0.5 text-left hover:bg-sidebar-hover",
              helper && "ml-4 pl-2",
            )}
          >
            <span className="relative flex-none">
              <KoboldHead
                size={helper ? 22 : 26}
                hat={member.hat}
                color={member.color}
                className={cn(line && "motion-safe:animate-breathe")}
              />
              {line && (
                <span className="absolute -top-0.5 -right-0.5 size-[7px] rounded-full bg-success ring-2 ring-sidebar" />
              )}
            </span>
            <span className="grid min-w-0 flex-1">
              <span className="truncate text-[13px] text-sidebar-strong">
                {member.name}
              </span>
              {calm ? (
                <Fading text={calmOf(member.id, line)} />
              ) : (
                <span className="truncate text-[11px] text-sidebar-muted">
                  {line ?? t("meet.resting")}
                </span>
              )}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
