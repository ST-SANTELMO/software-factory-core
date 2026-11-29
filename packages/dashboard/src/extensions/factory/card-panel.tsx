// A card opened beside the board, in a few clear parts: its head (number,
// type chip, title and one plain line saying where it is), what Needs you
// (only an open question, answered right here), what it asks for, and its
// History. GitHub is a link away. Esc or the backdrop closes it. A card not
// wanted any more is deleted at its foot, after a second click: closed as not
// planned and taken off the board.

import type { TFunction } from "i18next";
import {
  ArrowUpRight,
  Bell,
  CircleCheck,
  FileText,
  GitPullRequest,
  Hammer,
  Hand,
  ListTodo,
  type LucideIcon,
  X,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { queryClient, useRead } from "@/api/query";
import {
  type CardPanel as Panel,
  cardPanelSchema,
} from "@/api/schemas/factory";
import { Markdown } from "@/components/markdown";
import { cn } from "@/lib/utils";

import { type CardType, TypeMenu } from "@/components/card-type";
import type { Waiting } from "./answer-text";
import { Heading, History, ICON, STEP } from "./card-history";
import { openAsk, type Place, statusOf, type Where } from "./card-view";
import { DeleteCard } from "./delete-card";
import { AskForm } from "./waiting-card";

export function CardPanel({
  number,
  title,
  place,
  trace,
  waiting,
  onClose,
  onDelete,
}: Readonly<{
  number: number;
  // Shown at once, from the board, while the rest loads.
  title: string | null;
  // The board's column it is in, when the board shows it.
  place: Place | null;
  // What the builder did on it so far, while it builds.
  trace: string[];
  // The question it waits on, as the box above the columns shows it.
  waiting: Waiting | null;
  onClose: () => void;
  onDelete: () => void;
}>) {
  const t = useTranslation().t;
  const path = `/api/kobble/factory/card?number=${String(number)}`;
  const read = useRead(path, cardPanelSchema);
  const panel = read.data;
  const [sendProblem, setProblem] = useState<string | null>(null);
  const problem = sendProblem ?? read.problem;
  useCloseOnEscape(onClose);
  const pick = (type: CardType | null) => {
    if (!panel) return;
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
          chip={panel && <TypeMenu type={panel.type} onPick={pick} />}
        />
        {problem && (
          <p className="px-5 pt-4 text-[13px] text-destructive">{problem}</p>
        )}
        {panel ? (
          <Body
            panel={panel}
            place={place}
            trace={trace}
            waiting={waiting}
            // The answer is on the card now: read it again, so its bubble
            // and the new status show.
            onSent={() => {
              void queryClient.invalidateQueries({ queryKey: [path] });
            }}
          />
        ) : (
          !problem && <Loading title={title} />
        )}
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

function useCloseOnEscape(onClose: () => void) {
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("keydown", close);
    };
  }, [onClose]);
}

function PanelHead({
  number,
  url,
  chip,
  onClose,
}: Readonly<{
  number: number;
  url: string | null;
  chip: ReactNode;
  onClose: () => void;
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

// The icon for where the card is: building, waiting for you, ready for
// review, done (a hand for waiting; the bell is for the Needs you part).
const WHERE: Record<Where, LucideIcon> = {
  building: Hammer,
  asking: Hand,
  review: GitPullRequest,
  done: CircleCheck,
  other: ListTodo,
};

// The parts, top to bottom: the head (title and the one status line), what
// Needs you (only an open question), the pull request, what it asks for and
// the History.
function Body({
  panel,
  place,
  trace,
  waiting,
  onSent,
}: Readonly<{
  panel: Panel;
  place: Place | null;
  trace: string[];
  waiting: Waiting | null;
  onSent: () => void;
}>) {
  const t = useTranslation().t;
  const open = openAsk(panel.said);
  const status = statusOf(
    {
      place,
      building: panel.building,
      planned: panel.plan !== null,
      said: panel.said,
    },
    t,
  );
  const Where = WHERE[status.where];
  return (
    <div className="grid gap-6 px-5 py-5">
      <header className="grid gap-2.5">
        <h2 className="text-base leading-snug font-semibold">{panel.title}</h2>
        <p
          className={cn(
            STEP,
            "flex items-center gap-2 rounded-xl bg-ground px-3 py-2",
          )}
        >
          <Where aria-hidden className={ICON} />
          {status.words}
        </p>
      </header>
      {open && (
        <section
          aria-label={t("factory.panel.needsYou")}
          className="grid gap-3 rounded-xl border border-warning/40 bg-warning/[0.07] p-4"
        >
          <Heading icon={Bell}>{t("factory.panel.needsYou")}</Heading>
          {waiting ? (
            <AskForm waiting={waiting} onSent={onSent} />
          ) : (
            <div className={STEP}>
              <Markdown text={open.text} />
            </div>
          )}
        </section>
      )}
      {panel.pullRequest && <PullRequest pr={panel.pullRequest} />}
      {panel.about && (
        <section className="grid gap-2">
          <Heading icon={FileText}>{t("factory.panel.asksFor")}</Heading>
          <div className={STEP}>
            <Markdown text={panel.about} />
          </div>
          {panel.plan && <Plan text={panel.plan} />}
        </section>
      )}
      <History said={panel.said} trace={trace} />
    </div>
  );
}

// The agreed plan, folded away under what the card asks for.
function Plan({ text }: Readonly<{ text: string }>) {
  const t = useTranslation().t;
  return (
    <details className="grid gap-2 text-xs text-faint">
      <summary className="cursor-pointer hover:text-foreground">
        {t("factory.panel.plan")}
      </summary>
      <div className={STEP}>
        <Markdown text={text} />
      </div>
    </details>
  );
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

function prStateOf(
  pr: NonNullable<Panel["pullRequest"]>,
  m: TFunction,
): string {
  if (pr.state === "MERGED") return m("factory.panel.merged");
  if (pr.state !== "OPEN") return m("factory.panel.closed");
  return pr.draft ? m("factory.panel.draft") : m("factory.panel.open");
}
