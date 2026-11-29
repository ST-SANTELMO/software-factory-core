// A card's history, as a short timeline: a small day line over each day's
// steps. A builder's note is one short line with an icon and no name; a
// person's words are a bubble with only their name; each step has its time,
// faint, at the right. "See what it's doing" opens the builder's step-by-step
// view in the panel itself.

import {
  CircleCheck,
  CircleHelp,
  CirclePause,
  CircleX,
  Clock,
  FileCheck,
  Hammer,
  Info,
  type LucideIcon,
  MessageSquareReply,
  Play,
  SquareTerminal,
  TriangleAlert,
  Undo2,
  UserRound,
} from "lucide-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";

import { AgentTrace } from "@/components/agent-trace";
import { Markdown } from "@/components/markdown";
import { clockIn } from "@/i18n/format";
import { useLocale } from "@/i18n/use-t";
import { cn } from "@/lib/utils";

import { noteLine, type Said } from "./card-view";

// One style for headings, one for steps, one for small times.
export const HEADING = "text-[13px] font-semibold text-foreground";
export const STEP = "text-[13px] text-foreground";
const SMALL = "text-xs text-faint";
// The small icons, as quiet as the timeline's: same size, same grey.
export const ICON = "size-3.5 flex-none text-muted-foreground";

// The icon of each kind of note (the server's builder/protocol.ts).
const ICONS: Record<string, LucideIcon> = {
  question: CircleHelp,
  "plan-agreed": FileCheck,
  blocked: CirclePause,
  failed: CircleX,
  started: Play,
  progress: Hammer,
  "moved-back": Undo2,
  "review-ready": CircleCheck,
  fixed: MessageSquareReply,
  "checks-failed": TriangleAlert,
  "out-of-sessions": CirclePause,
  paused: CirclePause,
  replied: MessageSquareReply,
  "did-it-work": CircleHelp,
  "by-hand": UserRound,
};

// A heading with its small icon: one for each part of the panel.
export function Heading({
  icon: Icon,
  children,
}: Readonly<{ icon: LucideIcon; children: ReactNode }>) {
  return (
    <h3 className={cn(HEADING, "flex items-center gap-1.5")}>
      <Icon aria-hidden className={ICON} />
      {children}
    </h3>
  );
}

export function History({
  said,
  trace,
}: Readonly<{ said: Said[]; trace: string[] }>) {
  const t = useTranslation().t;
  const locale = useLocale();
  const [steps, showSteps] = useState(false);
  const dayOf = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
    });
  if (said.length === 0 && trace.length === 0) return null;
  return (
    <section className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <Heading icon={Clock}>{t("factory.panel.history")}</Heading>
        {trace.length > 0 && (
          <button
            type="button"
            aria-expanded={steps}
            onClick={() => {
              showSteps((was) => !was);
            }}
            className={cn(
              SMALL,
              "inline-flex items-center gap-1 hover:text-foreground hover:underline",
            )}
          >
            <SquareTerminal aria-hidden className="size-3 flex-none" />
            {steps ? t("factory.panel.hideSteps") : t("factory.panel.seeSteps")}
          </button>
        )}
      </div>
      {steps && <AgentTrace steps={trace} live />}
      <ol className="grid gap-2.5">
        {said.map((one, at) => {
          const first =
            at === 0 || dayOf(said[at - 1]?.at ?? one.at) !== dayOf(one.at);
          return (
            <li key={at} className="grid gap-2.5">
              {first && <p className={cn(SMALL, "pt-1")}>{dayOf(one.at)}</p>}
              {one.by === "person" ? (
                <Message one={one} />
              ) : (
                <Step said={said} at={at} />
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Time({ at }: Readonly<{ at: string }>) {
  const locale = useLocale();
  return <span className={cn(SMALL, "flex-none")}>{clockIn(locale, at)}</span>;
}

// The round icon at the start of a step.
function Dot({
  icon: Icon,
  hot = false,
}: Readonly<{ icon: LucideIcon; hot?: boolean }>) {
  return (
    <span
      className={cn(
        "relative z-10 grid size-6 flex-none place-items-center rounded-full",
        hot
          ? "bg-wash text-wash-foreground"
          : "bg-ground text-muted-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5" />
    </span>
  );
}

// A builder step: an icon, one line, the time at the right. No name.
function Step({ said, at }: Readonly<{ said: Said[]; at: number }>) {
  const t = useTranslation().t;
  const one = said[at];
  if (!one) return null;
  const answered =
    one.note === "question" &&
    said.slice(at + 1).some((later) => later.by === "person");
  return (
    <p className="flex min-w-0 items-center gap-2.5">
      <Dot icon={(one.note && ICONS[one.note]) || Info} />
      <span className={cn(STEP, "min-w-0 flex-1 truncate")}>
        {noteLine(said, at, t)}
        {answered && (
          <span className={SMALL}> · {t("factory.panel.answered")}</span>
        )}
      </span>
      <Time at={one.at} />
    </p>
  );
}

// A person's message: only their name, in full.
function Message({ one }: Readonly<{ one: Said }>) {
  return (
    <div className="flex min-w-0 gap-2.5">
      <Dot icon={UserRound} hot />
      <div className="grid min-w-0 flex-1 gap-1 rounded-xl bg-wash px-3.5 py-2.5 break-words">
        <p className="flex items-baseline justify-between gap-3">
          <span className={cn(STEP, "font-medium")}>{one.author}</span>
          <Time at={one.at} />
        </p>
        <div className={STEP}>
          <Markdown text={one.text} />
        </div>
      </div>
    </div>
  );
}
