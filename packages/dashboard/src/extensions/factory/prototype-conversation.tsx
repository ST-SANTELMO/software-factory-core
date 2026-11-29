// Prototype "Quieter factory messages": how a card's conversation reads.
// A: the builder's notes fold into one-line headings. B: a short timeline,
// only questions and people's words are bubbles. C: only what needs the
// owner, the full history behind "Show everything".
// Words are written straight in (one language) on purpose: a prototype.

import {
  ChevronRight,
  CircleCheck,
  CirclePause,
  CircleX,
  FileCheck,
  Flag,
  Hammer,
  HelpCircle,
  type LucideIcon,
  MessageSquareReply,
  Play,
  TriangleAlert,
  Undo2,
  UserRound,
} from "lucide-react";
import { useState } from "react";

import type { CardPanel as Panel } from "@/api/schemas/factory";
import { KoboldHead } from "@/components/kobold-face";
import { Markdown } from "@/components/markdown";
import { useLocale } from "@/i18n/use-t";
import { momentIn } from "@/i18n/format";
import { cn } from "@/lib/utils";

import { VARIANT } from "./prototype-switch";

type Said = Panel["said"][number];

// What each kind of note is called in one line, and its icon.
const KINDS: Record<string, { label: string; icon: LucideIcon }> = {
  question: { label: "Asks you a question", icon: HelpCircle },
  "plan-agreed": { label: "Plan agreed", icon: FileCheck },
  blocked: { label: "Stopped, waits for you", icon: CirclePause },
  failed: { label: "Could not finish", icon: CircleX },
  started: { label: "Started building", icon: Play },
  progress: { label: "Session report", icon: Hammer },
  "moved-back": { label: "Moved back to planning", icon: Undo2 },
  "review-ready": { label: "Ready for your review", icon: Flag },
  fixed: { label: "Answered the review", icon: MessageSquareReply },
  "checks-failed": { label: "Some checks fail", icon: TriangleAlert },
  "out-of-sessions": { label: "Out of sessions", icon: CirclePause },
  paused: { label: "Paused, usage limit", icon: CirclePause },
  replied: { label: "Replied", icon: MessageSquareReply },
  "did-it-work": { label: "Asks if it worked", icon: HelpCircle },
  "by-hand": { label: "Worked on by hand", icon: UserRound },
};
const OTHER = { label: "Update", icon: CircleCheck };

// The notes that wait for an answer or a decision from the owner.
const ASKS = new Set([
  "question",
  "blocked",
  "failed",
  "out-of-sessions",
  "checks-failed",
  "did-it-work",
]);

const kindOf = (one: Said) => (one.note && KINDS[one.note]) || OTHER;
const asks = (one: Said) => one.by === "factory" && !!one.note && ASKS.has(one.note);

// One short line for a builder note, in its own words: which session of
// three it finished, which check failed. Never the note's own text again.
function lineAt(said: Said[], at: number): string {
  const one = said[at];
  if (!one) return "";
  switch (one.note) {
    case "progress": {
      const before = said.slice(0, at);
      const started = before.findLastIndex((was) => was.note === "started");
      const n =
        before.slice(started + 1).filter((was) => was.note === "progress")
          .length + 1;
      return `Session ${String(Math.min(n, 3))} of 3 done`;
    }
    case "checks-failed": {
      const failed = /([a-z][a-z ]*?):\s*\**(\d+ failed)/i.exec(one.text);
      return failed?.[1] && failed[2]
        ? `Checks: ${failed[1].trim()}, ${failed[2]}`
        : "Some checks failed";
    }
    case "review-ready":
      return "Ready for your review";
    case "fixed":
      return "Review comments answered";
    default:
      return kindOf(one).label;
  }
}

export function Conversation({ said }: Readonly<{ said: Panel["said"] }>) {
  if (said.length === 0) return null;
  return (
    <section className="grid gap-3">
      <h3 className="text-[13px] font-semibold text-muted-foreground">
        Conversation
      </h3>
      {VARIANT === "B" ? (
        <Timeline said={said} />
      ) : VARIANT === "C" ? (
        <OnlyWhatNeedsYou said={said} />
      ) : (
        <Folded said={said} />
      )}
    </section>
  );
}

// ——— The one bubble, shared: people's words and questions in full.
function Bubble({ one }: Readonly<{ one: Said }>) {
  const locale = useLocale();
  const factory = one.by === "factory";
  return (
    <div
      className={cn(
        "grid min-w-0 gap-1 rounded-xl px-3.5 py-2.5 text-[13.5px] leading-relaxed break-words",
        factory ? "bg-ground" : "bg-wash",
      )}
    >
      <span className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
        {factory ? <KoboldHead size={16} /> : null}
        {factory ? "Kobble" : one.author}
        <span className="font-normal">· {momentIn(locale, one.at)}</span>
      </span>
      <Markdown text={one.text} />
    </div>
  );
}

// ——— A: the builder's notes as one-line headings, opened with a click.
function Folded({ said }: Readonly<{ said: Said[] }>) {
  // The note that asks for the owner now stays open.
  const last = said.at(-1);
  return (
    <>
      {said.map((one, at) =>
        one.by === "person" ? (
          <Bubble key={at} one={one} />
        ) : (
          <FoldedNote
            key={at}
            one={one}
            line={lineAt(said, at)}
            open={one === last && asks(one)}
          />
        ),
      )}
    </>
  );
}

function FoldedNote({
  one,
  line,
  open: opened,
}: Readonly<{ one: Said; line: string; open: boolean }>) {
  const [open, setOpen] = useState(opened);
  const locale = useLocale();
  return (
    <div className="min-w-0 rounded-xl bg-ground">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => {
          setOpen((was) => !was);
        }}
        className="flex w-full min-w-0 items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] hover:bg-wash"
      >
        <ChevronRight
          aria-hidden
          className={cn(
            "size-3.5 flex-none text-muted-foreground transition-transform duration-150",
            open && "rotate-90",
          )}
        />
        <span className="min-w-0 flex-1 truncate font-medium">{line}</span>
        <span className="flex-none text-xs text-muted-foreground">
          {momentIn(locale, one.at)}
        </span>
      </button>
      {open && (
        <div className="min-w-0 px-4 pb-3 text-[13.5px] leading-relaxed break-words">
          <Markdown text={one.text} />
        </div>
      )}
    </div>
  );
}

// ——— B: a short timeline; only questions and people's words are bubbles.
function Timeline({ said }: Readonly<{ said: Said[] }>) {
  return (
    <ol className="grid gap-0">
      {said.map((one, at) => (
        <li key={at} className="relative flex min-w-0 gap-3 pb-3 last:pb-0">
          {at < said.length - 1 && (
            <span
              aria-hidden
              className="absolute top-6 bottom-0 left-[11px] w-px bg-border-soft"
            />
          )}
          {one.by === "person" || (asks(one) && one.note !== "checks-failed") ? (
            <BubbleStep one={one} />
          ) : (
            <Step one={one} line={lineAt(said, at)} />
          )}
        </li>
      ))}
    </ol>
  );
}

function Dot({ icon: Icon, hot }: Readonly<{ icon: LucideIcon; hot?: boolean }>) {
  return (
    <span
      className={cn(
        "relative z-10 grid size-6 flex-none place-items-center rounded-full",
        hot ? "bg-wash text-wash-foreground" : "bg-ground text-muted-foreground",
      )}
    >
      <Icon aria-hidden className="size-3.5" />
    </span>
  );
}

function Step({ one, line }: Readonly<{ one: Said; line: string }>) {
  const locale = useLocale();
  const kind = kindOf(one);
  return (
    <>
      <Dot icon={kind.icon} />
      <p className="flex min-w-0 flex-1 items-center gap-2 pt-0.5 text-[13px]">
        <span className="min-w-0 flex-1 truncate font-medium">{line}</span>
        <span className="flex-none text-xs text-muted-foreground">
          {momentIn(locale, one.at)}
        </span>
      </p>
    </>
  );
}

function BubbleStep({ one }: Readonly<{ one: Said }>) {
  const kind = one.by === "person" ? { icon: UserRound } : kindOf(one);
  return (
    <>
      <Dot icon={kind.icon} hot />
      <div className="min-w-0 flex-1">
        <Bubble one={one} />
      </div>
    </>
  );
}

// ——— C: only what needs the owner; everything else behind a link.
function OnlyWhatNeedsYou({ said }: Readonly<{ said: Said[] }>) {
  const [all, setAll] = useState(false);
  // What waits for the owner: the factory's last word, when it asks and
  // nobody has answered it since.
  const lastFactory = said.findLastIndex((one) => one.by === "factory");
  const lastWord = said[lastFactory];
  const waiting =
    lastWord &&
    asks(lastWord) &&
    !said.slice(lastFactory + 1).some((one) => one.by === "person")
      ? lastWord
      : null;
  if (all)
    return (
      <>
        {said.map((one, at) => (
          <Bubble key={at} one={one} />
        ))}
        <ShowLink all onClick={() => { setAll(false); }} n={said.length} />
      </>
    );
  return (
    <>
      {waiting ? (
        <div className="grid gap-1.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-wash-foreground">
            <HelpCircle aria-hidden className="size-3.5" /> Waits for you
          </p>
          <Bubble one={waiting} />
        </div>
      ) : (
        <p className="text-[13px] text-muted-foreground">
          Nothing needs you right now.
        </p>
      )}
      <ShowLink all={false} onClick={() => { setAll(true); }} n={said.length} />
    </>
  );
}

function ShowLink({
  all,
  n,
  onClick,
}: Readonly<{ all: boolean; n: number; onClick: () => void }>) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="justify-self-start text-[13px] font-semibold text-primary hover:underline"
    >
      {all ? "Show only what needs you" : `Show everything (${String(n)})`}
    </button>
  );
}
