// Prototype "Quieter factory messages", variant B: the card's side panel in
// a few clear parts, top to bottom: the head (title and the one status
// line; the number and the type chip sit in the panel's top bar), "Needs
// you" (only while the builder asks something), "What it asks for", and
// "History" (the timeline by day). One style for headings, one for steps,
// one for small times. Words are written straight in (one language).

import {
  Check,
  ChevronDown,
  CircleCheck,
  Clock,
  FileText,
  GitPullRequest,
  Hammer,
  Hand,
  ListTodo,
  type LucideIcon,
  SquareTerminal,
  UserRound,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import type { CardPanel as Panel } from "@/api/schemas/factory";
import { AgentTrace } from "@/components/agent-trace";
import { type CardType, TYPES } from "@/components/card-type";
import { Markdown } from "@/components/markdown";
import { useLocale } from "@/i18n/use-t";
import { clockIn } from "@/i18n/format";
import { cn } from "@/lib/utils";

import { asks, Dot, kindOf, lineAt, type Reply } from "./prototype-conversation";
import { AskForm } from "./waiting-card";

type Said = Panel["said"][number];

const HEADING = "text-[13px] font-semibold text-foreground";
const STEP = "text-[13px] text-foreground";
// The small icons, as quiet as the timeline's: same size, same grey.
const ICON = "size-3.5 flex-none text-muted-foreground";

function Heading({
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

// Where the card is: building, waiting for you, ready for review, done.
function whereIcon(panel: Panel, status: string, asking: boolean): LucideIcon {
  if (asking) return Hand;
  if (status.startsWith("Ready for your review")) return GitPullRequest;
  if (panel.column === "done") return CircleCheck;
  if (panel.building) return Hammer;
  return ListTodo;
}
const SMALL = "text-xs text-faint";

// The type as one small chip beside the card's number; a click opens the
// three types to change it.
export function TypeMenu({
  type,
  onPick,
}: Readonly<{
  type: CardType | null;
  onPick: (type: CardType | null) => void;
}>) {
  const [open, setOpen] = useState(false);
  const shown = TYPES.find((one) => one.id === type);
  const name = (id: CardType) => id.charAt(0).toUpperCase() + id.slice(1);
  return (
    <span className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => {
          setOpen((was) => !was);
        }}
        className={cn(
          "inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-xs font-medium",
          shown ? shown.tint : "bg-ground text-muted-foreground",
        )}
      >
        {shown && <shown.Icon className="size-3" aria-hidden />}
        {shown ? name(shown.id) : "Set type"}
        <ChevronDown className="size-3 opacity-60" aria-hidden />
      </button>
      {open && (
        <span
          role="menu"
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
              <span className="flex-1">{name(id)}</span>
              {type === id && <Check className="size-3.5" aria-hidden />}
            </button>
          ))}
        </span>
      )}
    </span>
  );
}

// The builder's last word asks the owner something nobody answered yet.
function openAsk(said: Said[]): Said | null {
  const at = said.findLastIndex((one) => one.by === "factory");
  const one = said[at];
  if (!one || !asks(one) || one.note === "checks-failed") return null;
  return said.slice(at + 1).some((later) => later.by === "person") ? null : one;
}

export function PanelBodyB({
  panel,
  status,
  trace,
  reply,
  pullRequest,
}: Readonly<{
  panel: Panel;
  status: string;
  trace: string[];
  reply: Reply;
  pullRequest: ReactNode;
}>) {
  const open = openAsk(panel.said);
  return (
    <div className="grid gap-6 px-5 py-5">
      <header className="grid gap-2.5">
        <h2 className="text-base leading-snug font-semibold">{panel.title}</h2>
        <p className="flex items-center gap-2 rounded-xl bg-ground px-3 py-2 text-[13px] text-foreground">
          {(() => {
            const Icon = whereIcon(panel, status, open !== null);
            return <Icon aria-hidden className={ICON} />;
          })()}
          {status}
        </p>
      </header>
      {open && (
        <section
          aria-label="Needs you"
          className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] p-4"
        >
          <Heading icon={Hand}>Needs you</Heading>
          {open.note === "question" ? (
            <AskForm
              waiting={{
                number: panel.number,
                title: panel.title,
                url: panel.url,
                text: open.text,
                ask: {
                  about: "",
                  where: "",
                  question: reply.question ?? open.text,
                  answers: reply.answers,
                  suggested: reply.suggested,
                },
              }}
            />
          ) : (
            <div className={STEP}>
              <Markdown text={open.text} />
            </div>
          )}
        </section>
      )}
      {pullRequest}
      {panel.about && (
        <section className="grid gap-2">
          <Heading icon={FileText}>What it asks for</Heading>
          <div className={STEP}>
            <Markdown text={panel.about} />
          </div>
        </section>
      )}
      <History said={panel.said} trace={trace} />
    </div>
  );
}

// The timeline, a small day line over each day's steps.
function History({
  said,
  trace,
}: Readonly<{ said: Said[]; trace: string[] }>) {
  const locale = useLocale();
  const [steps, showSteps] = useState(false);
  const dayOf = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: "numeric", month: "short" });
  if (said.length === 0 && trace.length === 0) return null;
  return (
    <section className="grid gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <Heading icon={Clock}>History</Heading>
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
            {steps ? "Hide what it's doing" : "See what it's doing"}
          </button>
        )}
      </div>
      {steps && <AgentTrace steps={trace} live />}
      <ol className="grid gap-2.5">
        {said.map((one, at) => {
          const first = at === 0 || dayOf(said[at - 1]?.at ?? one.at) !== dayOf(one.at);
          return (
            <li key={at} className="grid gap-2.5">
              {first && <p className={cn(SMALL, "pt-1")}>{dayOf(one.at)}</p>}
              {one.by === "person" ? (
                <Message one={one} />
              ) : (
                <Step one={one} said={said} at={at} />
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

// A builder step: an icon, one line, the time at the right. No name.
function Step({
  one,
  said,
  at,
}: Readonly<{ one: Said; said: Said[]; at: number }>) {
  const answered =
    one.note === "question" && said.slice(at + 1).some((l) => l.by === "person");
  return (
    <p className="flex min-w-0 items-center gap-2.5">
      <Dot icon={kindOf(one).icon} />
      <span className={cn(STEP, "min-w-0 flex-1 truncate")}>
        {lineAt(said, at)}
        {answered && <span className={SMALL}> · Answered</span>}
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
