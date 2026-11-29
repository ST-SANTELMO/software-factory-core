// A card opened beside the board: its type (changed with a click), where
// the work is, what it asks for, the agreed plan, the pull request, and the
// conversation with the factory; GitHub is a link away. Esc or the
// backdrop closes it. A card not wanted any more is deleted at its foot,
// after a second click: closed as not planned and taken off the board.

import type { TFunction } from "i18next";
import { ArrowUpRight, GitPullRequest, X } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, useRead } from "@/api/query";
import {
  type CardPanel as Panel,
  cardPanelSchema,
} from "@/api/schemas/factory";
import { AgentTrace } from "@/components/agent-trace";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { type CardType, TypePicker } from "@/components/card-type";
import { DeleteCard } from "./delete-card";
import { Conversation, type Reply } from "./prototype-conversation";
import { PanelBodyB, TypeMenu } from "./prototype-panel-b";
import { VARIANT } from "./prototype-switch";
import { answerDemo, DEMO_ASK, demoPanel, isDemo, useDemoAnswer } from "./prototype-demo";

export function CardPanel({
  number,
  title,
  trace,
  onClose,
  onDelete,
}: Readonly<{
  number: number;
  // Shown at once, from the board, while the rest loads.
  title: string | null;
  // What the builder did on it so far, while it builds.
  trace: string[];
  onClose: () => void;
  onDelete: () => void;
}>) {
  const t = useTranslation().t;
  const path = `/api/kobble/factory/card?number=${String(number)}`;
  // A made-up card (prototype) is not read from the server.
  const demo = isDemo(number);
  useDemoAnswer();
  const read = useRead(demo ? null : path, cardPanelSchema);
  const [demoType, setDemoType] = useState<CardType | null | undefined>();
  const panel = demo
    ? { ...demoPanel(number), ...(demoType === undefined ? {} : { type: demoType }) }
    : read.data;
  const [sendProblem, setProblem] = useState<string | null>(null);
  const problem = sendProblem ?? read.problem;
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [onClose]);
  const pick = (type: CardType | null) => {
    if (!panel) return;
    if (demo) {
      setDemoType(type);
      return;
    }
    // Shown at once; the server's next answer confirms it.
    queryClient.setQueryData([path], { ...panel, type });
    post("/api/kobble/factory/type", { number, type: type ?? "none" }).catch(
      (error: unknown) => {
        setProblem(messageOf(error));
      },
    );
  };
  return (
    <div className="fixed inset-0 z-40 flex justify-end">
      <button
        type="button"
        aria-label={t("factory.panel.close")}
        className="absolute inset-0 bg-[rgb(20_24_36/0.18)]"
        onClick={onClose}
      />
      <aside
        aria-label={t("factory.panel.cardLabel", { number })}
        className="relative flex h-full w-[460px] max-w-full animate-slide-in flex-col overflow-y-auto bg-card shadow-[-12px_0_40px_-16px_rgb(20_24_36/0.25)]"
      >
        <PanelHead
          number={number}
          url={panel?.url ?? null}
          onClose={onClose}
          chip={
            VARIANT === "B" && panel ? (
              <TypeMenu type={panel.type} onPick={pick} />
            ) : null
          }
        />
        {problem && (
          <p className="px-5 pt-4 text-[13px] text-destructive">{problem}</p>
        )}
        <Shown
          reply={{
            answers: demo ? DEMO_ASK.answers : [],
            suggested: demo ? DEMO_ASK.suggested : null,
            send: (text) => {
              if (demo) {
                answerDemo(text);
                return;
              }
              post("/api/work/answer", { number, text }).catch(
                (error: unknown) => {
                  setProblem(messageOf(error));
                },
              );
            },
          }}
          panel={panel}
          problem={problem}
          title={title}
          trace={trace}
          onPick={pick}
        />
        {panel && (
          <DeleteCard
            number={number}
            building={panel.building}
            onDelete={onDelete}
          />
        )}
      </aside>
    </div>
  );
}

function PanelHead({
  number,
  url,
  onClose,
  chip,
}: Readonly<{
  number: number;
  url: string | null;
  onClose: () => void;
  chip: ReactNode;
}>) {
  const t = useTranslation().t;
  return (
    <header className="flex items-center gap-2 border-b border-border-soft px-5 py-3.5">
      <span className="text-[13px] text-muted-foreground">#{number}</span>
      {chip}
      <span className="flex-1" />
      {url && (
        <a
          href={url}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary"
        >
          {t("factory.openOnGitHub")}{" "}
          <ArrowUpRight className="size-3.5" aria-hidden />
        </a>
      )}
      <button
        type="button"
        aria-label={t("factory.panel.close")}
        className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-ground"
        onClick={onClose}
      >
        <X className="size-4" aria-hidden />
      </button>
    </header>
  );
}

// The card's own page: what it is, or a sketch of it while it loads.
function Shown({
  panel,
  problem,
  title,
  trace,
  reply,
  onPick,
}: Readonly<{
  panel: Panel | null;
  problem: string | null;
  title: string | null;
  trace: string[];
  reply: Reply;
  onPick: (type: CardType | null) => void;
}>) {
  if (panel)
    return <Body panel={panel} trace={trace} reply={reply} onPick={onPick} />;
  return problem ? null : <Loading title={title} />;
}

function Loading({ title }: Readonly<{ title: string | null }>) {
  return (
    <div className="grid gap-3 p-5">
      {title && <h2 className="text-[17px] font-semibold">{title}</h2>}
      {[70, 40, 90].map((width) => (
        <span
          key={width}
          className="h-4 animate-pulse rounded bg-ground"
          style={{ width: `${String(width)}%` }}
        />
      ))}
    </div>
  );
}

function Body({
  panel,
  trace,
  reply,
  onPick,
}: Readonly<{
  panel: Panel;
  trace: string[];
  reply: Reply;
  onPick: (type: CardType | null) => void;
}>) {
  const t = useTranslation().t;
  const [steps, showSteps] = useState(false);
  if (VARIANT === "B")
    return (
      <PanelBodyB
        panel={panel}
        status={statusLine(panel)}
        trace={trace}
        reply={reply}
        pullRequest={
          panel.pullRequest ? <PullRequest pr={panel.pullRequest} /> : null
        }
      />
    );
  return (
    <div className="grid gap-6 px-5 py-5">
      <div className="grid gap-3">
        <h2 className="text-base leading-snug font-semibold">{panel.title}</h2>
        <TypePicker type={panel.type} onPick={onPick} />
        <p className="rounded-xl bg-ground px-3 py-2 text-[13px] text-foreground-2">
          {statusLine(panel)}
        </p>
        {trace.length > 0 && (
          <div className="grid gap-2">
            <button
              type="button"
              aria-expanded={steps}
              onClick={() => {
                showSteps((was) => !was);
              }}
              className="justify-self-start text-xs text-muted-foreground hover:text-foreground hover:underline"
            >
              {steps ? "Hide what it's doing" : "See what it's doing"}
            </button>
            {steps && <AgentTrace steps={trace} live />}
          </div>
        )}
      </div>
      {panel.pullRequest && <PullRequest pr={panel.pullRequest} />}
      {panel.about && (
        <Section title={t("factory.panel.asksFor")} text={panel.about} />
      )}
      {panel.plan && (
        <Section title={t("factory.panel.plan")} text={panel.plan} />
      )}
      <Conversation said={panel.said} />
    </div>
  );
}

// Where the card is, in one plain line: from the factory's last note.
function statusLine(panel: Panel): string {
  const notes = panel.said.flatMap((one) => (one.note ? [one.note] : []));
  const last = notes.at(-1);
  // The owner answered the builder's last word: the card is back in To do.
  const lastAt = panel.said.findLastIndex((one) => one.note);
  if (
    last &&
    ["question", "blocked", "failed", "out-of-sessions"].includes(last) &&
    panel.said.slice(lastAt + 1).some((one) => one.by === "person")
  )
    return "Back in To do: the builder picks it up";
  const started = notes.lastIndexOf("started");
  const session =
    notes.slice(started + 1).filter((note) => note === "progress").length + 1;
  switch (last) {
    case "question":
      return "Waiting for your answer";
    case "blocked":
      return "Stopped, waiting for you";
    case "failed":
      return "Could not finish";
    case "out-of-sessions":
      return "Not finished: continue to give it more time";
    case "checks-failed":
      return "Built, but some checks still fail";
    case "review-ready":
      return "Ready for your review";
    case "fixed":
      return "Review comments answered";
    case "plan-agreed":
      return "Ready to build";
    case "moved-back":
      return "Moved back to planning";
    case "paused":
      return "Paused, it carries on by itself";
    default:
      return panel.building
        ? `Building, session ${String(Math.min(session, 3))} of 3`
        : panel.status;
  }
}

function PullRequest({
  pr,
}: Readonly<{ pr: NonNullable<Panel["pullRequest"]> }>) {
  const t = useTranslation().t;
  const state = prStateOf(pr, t);
  return (
    <a
      href={pr.url}
      target="_blank"
      rel="noreferrer"
      className="flex items-center gap-3 rounded-xl px-4 py-3 shadow-card transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_-12px_rgb(20_24_36/0.3)]"
    >
      <GitPullRequest className="size-5 text-primary" aria-hidden />
      <span className="flex-1 font-semibold">
        {t("factory.panel.pullRequest")}
      </span>
      <span className="rounded-full bg-wash px-2.5 py-0.5 text-xs font-medium text-wash-foreground">
        {state}
      </span>
    </a>
  );
}

function Section({ title, text }: Readonly<{ title: string; text: string }>) {
  return (
    <section className="grid gap-2">
      <h3 className="text-[13px] font-semibold text-muted-foreground">
        {title}
      </h3>
      <div className="text-[13px] leading-relaxed">
        <Markdown text={text} />
      </div>
    </section>
  );
}

function prStateOf(
  pr: NonNullable<Panel["pullRequest"]>,
  m: TFunction,
): string {
  if (pr.state === "MERGED") return m("factory.panel.merged");
  if (pr.state !== "OPEN") return m("factory.panel.closed");
  return pr.draft ? m("factory.panel.draft") : m("factory.panel.open");
}
