// What waits for the owner above the columns: a card the factory stopped on
// with a question. Its head is one line (number, title, Open card); under it
// the question in plain words and its answers (each with what it means, the
// factory's suggestion tagged); the owner picks one or writes their own and
// sends it, which posts it on the card as if written on GitHub. "Talk it
// through" opens the question as an exploration with the kobold. The same
// question and answers are in the card's panel (AskForm).

import {
  ArrowUpRight,
  Check,
  CircleHelp,
  MessagesSquare,
  Send,
  Star,
} from "lucide-react";
import { use, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { FIELD_AREA } from "@/lib/field-style";
import { messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Markdown } from "@/components/markdown";

import { answerText, type Waiting } from "./answer-text";
import { OpenCard } from "./board-card";

export function WaitingCards({ waiting }: Readonly<{ waiting: Waiting[] }>) {
  const t = useTranslation().t;
  if (waiting.length === 0) return null;
  return (
    <section aria-label={t("factory.waitingForYou")} className="grid gap-3">
      {waiting.map((one) => (
        <WaitingCard key={one.number} waiting={one} />
      ))}
    </section>
  );
}

// The box above the columns: a head in one line, then the question.
function WaitingCard({ waiting }: Readonly<{ waiting: Waiting }>) {
  return (
    <article className="grid gap-4 rounded-xl border border-warning/40 bg-warning/[0.07] px-5 py-4">
      <WaitingHead waiting={waiting} />
      <AskForm waiting={waiting} mark />
    </article>
  );
}

// The question with its answers, the box for an own answer, Send and Talk it
// through: the same in the box above the columns and in the card's panel, so
// answering in either does exactly the same. `mark` puts a "?" before the
// question; `onSent` runs once the answer is on the card.
export function AskForm({
  waiting,
  mark = false,
  onSent,
}: Readonly<{ waiting: Waiting; mark?: boolean; onSent?: () => void }>) {
  const t = useTranslation().t;
  const [picked, pick] = useState<string | null>(null);
  const [own, write] = useState("");
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { ask } = waiting;
  const said = answerText(waiting, picked, own);
  const send = () => {
    setSending(true);
    setProblem(null);
    post("/api/work/answer", { number: waiting.number, text: said }).then(
      () => {
        onSent?.();
      },
      (error: unknown) => {
        setSending(false);
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="grid gap-4">
      <p className="flex items-start gap-2 text-[15px] leading-snug font-semibold">
        {mark && (
          <CircleHelp
            aria-hidden
            className="mt-[3px] size-3.5 flex-none text-muted-foreground"
          />
        )}
        <span className="min-w-0">
          <Markdown text={ask?.question ?? waiting.text} inline />
        </span>
      </p>
      {ask && ask.answers.length > 0 && (
        <Answers
          ask={ask}
          picked={own.trim() ? null : picked}
          onPick={(key) => {
            pick(key);
            write("");
          }}
        />
      )}
      <label className="grid gap-1.5 text-[13px]">
        <span className="text-muted-foreground">
          {t("factory.waiting.own")}
        </span>
        <textarea
          value={own}
          onChange={(event) => {
            write(event.target.value);
            if (event.target.value.trim()) pick(null);
          }}
          rows={3}
          className={FIELD_AREA}
        />
      </label>
      {problem && <p className="text-[13px] text-destructive">{problem}</p>}
      <div className="flex flex-wrap gap-2">
        <Button size="pill" disabled={!said || sending} onClick={send}>
          <Send aria-hidden />
          {sending ? t("factory.waiting.sending") : t("factory.waiting.send")}
        </Button>
        <TalkItThrough waiting={waiting} onProblem={setProblem} />
      </div>
    </div>
  );
}

function TalkItThrough({
  waiting,
  onProblem,
}: Readonly<{ waiting: Waiting; onProblem: (problem: string) => void }>) {
  const t = useTranslation().t;
  const navigate = useNavigate();
  return (
    <Button
      size="pill"
      variant="ring"
      onClick={() => {
        talkItThrough(waiting).then(
          (to) => {
            if (to) void navigate(to);
          },
          (error: unknown) => {
            onProblem(messageOf(error));
          },
        );
      }}
    >
      <MessagesSquare aria-hidden className="size-4" />
      {t("factory.waiting.talk")}
    </Button>
  );
}

// One line: the number, the title once, and a quiet link that opens the
// card's panel (not GitHub).
function WaitingHead({ waiting }: Readonly<{ waiting: Waiting }>) {
  const t = useTranslation().t;
  const open = use(OpenCard);
  return (
    <header className="flex items-baseline gap-2">
      <span className="flex-none text-xs text-faint">#{waiting.number}</span>
      <span className="min-w-0 flex-1 truncate text-[13px] font-medium">
        {waiting.title}
      </span>
      <button
        type="button"
        aria-label={t("factory.waiting.openLabel", { number: waiting.number })}
        onClick={() => {
          open(waiting.number);
        }}
        className="inline-flex flex-none items-center gap-0.5 text-xs text-faint hover:text-foreground hover:underline"
      >
        {t("factory.waiting.open")}
        <ArrowUpRight aria-hidden className="size-3" />
      </button>
    </header>
  );
}

function Answers({
  ask,
  picked,
  onPick,
}: Readonly<{
  ask: NonNullable<Waiting["ask"]>;
  picked: string | null;
  onPick: (key: string) => void;
}>) {
  const t = useTranslation().t;
  return (
    <div
      role="radiogroup"
      aria-label={t("factory.waiting.pick")}
      className="grid gap-2"
    >
      <p className="text-[13px] text-muted-foreground">
        {t("factory.waiting.pick")}
      </p>
      {ask.answers.map((one) => {
        const on = picked === one.key;
        return (
          <button
            key={one.key}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => {
              onPick(one.key);
            }}
            className={cn(
              "flex items-start gap-3 rounded-xl border bg-card px-3.5 py-2.5 text-left text-[13px]",
              on ? "border-foreground/40 bg-wash" : "border-border",
            )}
          >
            <span className="w-4 font-semibold">{one.key}</span>
            <span className="grid flex-1 gap-0.5">
              <span className="font-medium">
                <Markdown text={one.answer} inline />
              </span>
              {one.means && (
                <span className="text-muted-foreground">
                  <Markdown text={one.means} inline />
                </span>
              )}
            </span>
            {ask.suggested === one.key && (
              <span className="inline-flex items-center gap-1 text-xs text-faint">
                <Star aria-hidden className="size-3" />
                {t("factory.waiting.suggested")}
              </span>
            )}
            {on && <Check aria-hidden className="size-4" />}
          </button>
        );
      })}
      <p className="text-center text-xs text-faint">
        {t("factory.waiting.or")}
      </p>
    </div>
  );
}

// The question as an exploration, to open with the kobold: where it is.
async function talkItThrough(waiting: Waiting): Promise<string | null> {
  const question = waiting.ask?.question ?? waiting.text;
  const made = await post<{ exploration?: { id: string } }>(
    "/api/kobble/explorations",
    {
      title: `Card #${String(waiting.number)}: ${waiting.title}`,
      problem: [question, waiting.ask?.about, waiting.url]
        .filter(Boolean)
        .join("\n\n"),
    },
  );
  return made.exploration
    ? `/explore/${encodeURIComponent(made.exploration.id)}`
    : null;
}
