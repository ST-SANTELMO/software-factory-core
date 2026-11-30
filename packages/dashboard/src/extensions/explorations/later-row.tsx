// An exploration kept for later, in Explorations › Later: agreed and its
// spec written, but the builder would need longer than the team's limit
// (Settings › AI models, Builder). Build now sends it to the builder as a card in To
// do, from the spec it already has; Split it sends it as the smaller cards
// the spec writer split it into, each waiting for the one before; Keep
// exploring opens it again, to make it smaller.

import type { TFunction } from "i18next";
import { Clock, Hammer, Lightbulb, Split } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";

import { type ExplorationRow, messageOf, post } from "@/api/client";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ROW } from "@/components/page-bits";

import { explorationPath } from "./waiting-row";

type Estimate = NonNullable<ExplorationRow["kept"]>["estimate"];

// "40–70 min", "1–2 h", "2 h": hours from 90 minutes, to the half hour.
export function spanWords(estimate: Estimate, t: TFunction): string {
  if (estimate.high < 90)
    return t("explore.span.minutes", {
      low: estimate.low,
      high: estimate.high,
    });
  const hours = (minutes: number) => Math.round((minutes / 60) * 2) / 2;
  const [low, high] = [hours(estimate.low), hours(estimate.high)];
  // Both ends round to the same: "2 h", never "2–2 h".
  if (low === high) return t("explore.span.hour", { n: high });
  return t("explore.span.hours", { low, high });
}

type Press = "build" | "split" | "explore";

// Split into N cards: shown when the spec writer split it into parts.
export function SplitButton({
  parts,
  busy,
  disabled,
  onPress,
}: Readonly<{
  parts: number;
  busy: boolean;
  disabled: boolean;
  onPress: () => void;
}>) {
  const { t } = useTranslation();
  if (parts < 2) return null;
  return (
    <Button
      variant="ring"
      size="pill-sm"
      busy={busy}
      disabled={disabled}
      onClick={onPress}
    >
      <Split aria-hidden />
      {t("explore.splitIt", { count: parts })}
    </Button>
  );
}

// Build now, Split it or Keep exploring, pressed on the row.
function useLaterPress(id: string) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState<Press | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const press = (what: Press) => {
    setBusy(what);
    setProblem(null);
    const path = what === "explore" ? "explore-again" : "hand-off";
    post(`/api/kobble/explorations/${path}`, {
      id,
      ...(what === "split" ? { split: true } : {}),
    }).then(
      () => {
        setBusy(null);
        if (what === "explore") void navigate(explorationPath(id));
      },
      (error: unknown) => {
        setBusy(null);
        setProblem(messageOf(error));
      },
    );
  };
  return { busy, problem, press };
}

export function LaterRow({ row }: Readonly<{ row: ExplorationRow }>) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { busy, problem, press } = useLaterPress(row.id);
  const since = row.kept
    ? new Date(row.kept.since).toLocaleDateString(i18n.language, {
        day: "numeric",
        month: "short",
      })
    : null;
  return (
    <div className={cn(ROW, "transition-colors hover:bg-surface")}>
      <span className="grid size-9 flex-none place-items-center rounded-xl bg-wash text-wash-foreground">
        <Clock aria-hidden className="size-[18px]" />
      </span>
      <span className="grid min-w-0 flex-1">
        <button
          type="button"
          className="w-fit text-left font-semibold hover:underline"
          onClick={() => {
            void navigate(explorationPath(row.id));
          }}
        >
          {row.title}
        </button>
        <span className="truncate text-[12.5px] text-muted-foreground">
          {row.kept &&
            t("explore.estimate", { span: spanWords(row.kept.estimate, t) })}
          {since && ` · ${t("explore.keptSince", { date: since })}`}
        </span>
        {problem && (
          <span role="alert" className="text-[12.5px] text-destructive">
            {problem}
          </span>
        )}
      </span>
      <Button
        variant="ring"
        size="pill-sm"
        busy={busy === "explore"}
        disabled={busy !== null}
        onClick={() => {
          press("explore");
        }}
      >
        <Lightbulb aria-hidden />
        {t("explore.exploreAgain")}
      </Button>
      <SplitButton
        parts={row.kept?.parts ?? 0}
        busy={busy === "split"}
        disabled={busy !== null}
        onPress={() => {
          press("split");
        }}
      />
      <Button
        size="pill-sm"
        busy={busy === "build"}
        disabled={busy !== null}
        onClick={() => {
          press("build");
        }}
      >
        <Hammer aria-hidden />
        {busy === "build" ? t("explore.buildingNow") : t("explore.buildNow")}
      </Button>
    </div>
  );
}
