// Updates in the sidebar, only when something needs the owner (see
// updateRow): changes ready to take, an update running, changes this folder
// cannot take yet, a newer Kobble and where its upgrade card is, or that it
// just updated. Pressed, it opens what there is to know and do: the
// changes, Update, Look again, and preparing the new Kobble as a card for
// the builder. Update and Prepare close it: the row then says what happens.
// The "Update by itself" switch is in Settings › Updates.

import {
  ArrowDownToLine,
  CircleCheck,
  Download,
  ExternalLink,
  PackagePlus,
  RefreshCw,
  Sparkles,
  TriangleAlert,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { messageOf, post } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useRead } from "@/api/query";
import { updatesViewSchema } from "@/api/schemas/updates";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/use-t";
import { messagesIn } from "@/i18n/messages";

import type { UpdatesView } from "@/api/schemas/updates";
import {
  type UpdateRow as Row,
  updateRow,
  updatesSummary,
  upgradeStep,
} from "./updates-model";

const ICON: Record<Row["tone"], ReactNode> = {
  busy: <RefreshCw aria-hidden className="animate-spin text-blue" />,
  new: <ArrowDownToLine aria-hidden className="text-blue" />,
  blocked: <TriangleAlert aria-hidden className="text-warning" />,
  release: <Sparkles aria-hidden className="text-blue" />,
  done: <CircleCheck aria-hidden className="text-success" />,
};

const FRAME: Record<Row["tone"], string> = {
  busy: "border-sidebar-border bg-card",
  new: "border-sidebar-border bg-card",
  blocked: "border-warning/40 bg-warning/10",
  release: "border-sidebar-border bg-card",
  done: "border-success/30 bg-success/10",
};

export function UpdateRow() {
  const { data } = useRead("/api/updates", updatesViewSchema);
  const [open, setOpen] = useState(false);
  const { locale } = useLanguage();
  const row = data ? updateRow(data, undefined, messagesIn(locale)) : null;
  if (!data || !row) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          className={cn(
            "mb-1.5 grid w-full gap-0.5 rounded-[10px] border px-3 py-2 text-left hover:brightness-[0.98]",
            FRAME[row.tone],
          )}
        >
          <span className="flex items-center gap-2 text-[13px] font-medium text-sidebar-strong [&_svg]:size-[14px] [&_svg]:flex-none">
            {ICON[row.tone]}
            {row.title}
          </span>
          {row.text && (
            <span className="line-clamp-2 text-xs text-sidebar-muted">
              {row.text}
            </span>
          )}
        </button>
      </DialogTrigger>
      <DialogContent className="grid max-w-[460px] gap-3.5">
        <UpdateDetails
          data={data}
          onStarted={() => {
            setOpen(false);
          }}
        />
      </DialogContent>
    </Dialog>
  );
}

function UpdateDetails({
  data,
  onStarted,
}: Readonly<{ data: UpdatesView; onStarted: () => void }>) {
  const { problem, pressed, press } = usePress(onStarted);
  const { locale } = useLanguage();
  const m = messagesIn(locale);
  const summary = updatesSummary(data, { m, locale });
  const { release } = data;
  return (
    <>
      <DialogTitle className="text-base font-semibold">
        {summary.title}
      </DialogTitle>
      {summary.text && (
        <div className="text-[13px] text-foreground-2">
          <Markdown text={summary.text} />
        </div>
      )}
      {summary.changes.length > 0 && (
        <ul className="grid rounded-[10px] border border-line-soft text-[13px]">
          {summary.changes.map((change) => (
            <li
              key={change}
              className="border-t border-line-soft px-3 py-2 first:border-t-0"
            >
              {change}
            </li>
          ))}
        </ul>
      )}
      {summary.files.length > 0 && (
        <ul className="text-xs text-muted-foreground">
          {summary.files.map((file) => (
            <li key={file}>
              <code>{file}</code>
            </li>
          ))}
        </ul>
      )}
      {release.newest && (
        <ReleaseBox
          release={release}
          pressed={pressed}
          onPrepare={() => {
            press("/api/updates/prepare-release", true);
          }}
        />
      )}
      <Problem text={problem ?? release.problem} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button
          variant="outline"
          className="h-8 px-3 text-[13px]"
          disabled={data.looking || data.updating}
          onClick={() => {
            press("/api/updates/look");
          }}
        >
          <RefreshCw aria-hidden />
          {m("updates.lookAgain")}
        </Button>
        {summary.canUpdate && (
          <Button
            className="h-8 px-3 text-[13px]"
            disabled={pressed}
            onClick={() => {
              press("/api/updates/update", true);
            }}
          >
            <Download aria-hidden />
            {m("updates.updateNow")}
          </Button>
        )}
      </div>
    </>
  );
}

function Problem({ text }: Readonly<{ text: string | null }>) {
  return text ? <p className="text-[13px] text-destructive">{text}</p> : null;
}

// A press of a button: Look again stays open (its answer shows in the
// dialog); Update and Prepare close it once the factory took them, and the
// row follows.
function usePress(onStarted: () => void) {
  const [problem, setProblem] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const press = (path: string, close = false) => {
    setProblem(null);
    setPressed(true);
    post(path)
      .then(() => {
        if (close) onStarted();
      })
      .catch((error: unknown) => {
        setProblem(messageOf(error));
      })
      .finally(() => {
        setPressed(false);
      });
  };
  return { problem, pressed, press };
}

// The one thing to do about the upgrade card: Prepare (none yet) or Build
// it now (it waits in Backlog).
function upgradeAction(
  card: UpdatesView["release"]["card"],
  m: ReturnType<typeof messagesIn>,
): string | null {
  if (!card) return m("updates.release.prepare");
  return card.step === "parked" ? m("updates.release.buildNow") : null;
}

// A newer Kobble: what happens with it, where its upgrade card is, and the
// one thing to do: Prepare the upgrade (no card yet) or Build it now (the
// card waits in Backlog); links to the card and its pull request.
function ReleaseBox({
  release,
  pressed,
  onPrepare,
}: Readonly<{
  release: UpdatesView["release"];
  pressed: boolean;
  onPrepare: () => void;
}>) {
  const m = messagesIn(useLanguage().locale);
  const { card } = release;
  const action = upgradeAction(card, m);
  return (
    <div className="grid gap-2 rounded-[10px] bg-surface px-3 py-2.5 text-[13px]">
      <span className="font-medium">
        {m("updates.release.out", { version: release.newest ?? "" })}
      </span>
      <span className="text-foreground-2">
        {card ? upgradeStep(card, m) : m("updates.release.canPrepare")}
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {action && (
          <Button
            variant="outline"
            className="h-8 px-3 text-[13px]"
            disabled={pressed}
            onClick={onPrepare}
          >
            {pressed ? (
              <RefreshCw aria-hidden className="animate-spin" />
            ) : (
              <PackagePlus aria-hidden />
            )}
            {action}
          </Button>
        )}
        {card?.url && card.number !== null && (
          <OutLink href={card.url}>
            {m("updates.release.openCard", { number: card.number })}
          </OutLink>
        )}
        {card?.pullRequest && (
          <OutLink href={card.pullRequest}>
            {m("updates.release.openPullRequest")}
          </OutLink>
        )}
      </div>
    </div>
  );
}

function OutLink({
  href,
  children,
}: Readonly<{ href: string; children: ReactNode }>) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-center gap-1 text-blue hover:underline"
    >
      {children}
      <ExternalLink aria-hidden className="size-3" />
    </a>
  );
}
