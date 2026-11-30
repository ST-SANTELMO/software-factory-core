// One exploration: a bar at the top (back, its title, Drop, Hand off the
// agreed prototype), the canvas the kobold and the team work on (left), and
// the conversation with the kobold (right). The plan so far opens from a
// small Plan button in the top bar. Opening one that waits starts
// it, and its prototype runs on the board by itself. Handed off or dropped,
// it closes; kept for later (longer to build than the team's limit), it
// shows the estimate with Keep exploring and Build now.

import { Link, useNavigate } from "react-router";
import { Archive, ChevronLeft, Hammer, Lightbulb, Send } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import { handOffProblem } from "@/i18n/server-texts";
import { type ExplorationPage as Page, messageOf, post } from "@/api/client";
import { ProblemBox } from "@/components/layout/problem-box";
import { Button } from "@/components/ui/button";
import { useRead } from "@/api/query";
import { explorationPageSchema } from "@/api/schemas/explorations";

import { Board } from "./board/canvas";
import { BoardProblem } from "./board/board-problem";
import { useLivePrototype } from "./board/live-prototype";
import { handOffMissing } from "./hand-off-needs";
import { HandingOff } from "./handing-off";
import { SplitButton, spanWords } from "./later-row";
import { PlanButton } from "./plan-dialog";
import { TalkPanel } from "./side-panel";

export function ExplorationPage({ id }: Readonly<{ id: string }>) {
  const t = useTranslation().t;
  const { data, problem } = useRead(
    `/api/kobble/exploration?id=${encodeURIComponent(id)}`,
    explorationPageSchema,
  );
  const [said, say] = useState<string | null>(null);
  // The things a person attached to what they type next.
  const [attached, setAttached] = useState<string[]>([]);
  const { press, pending } = usePress(id, say);
  const waiting = data?.exploration.status === "waiting";
  useEffect(() => {
    if (waiting)
      post("/api/kobble/explorations/start", { id }).catch((error: unknown) => {
        say(messageOf(error));
      });
  }, [waiting, id]);
  useLivePrototype(data);
  useClosed(data?.exploration.status);
  if (!data)
    return problem ? (
      <ProblemBox title={t("explore.cannotRead")} text={problem} />
    ) : null;
  return (
    <div className="flex h-dvh flex-col">
      <TopBar page={data} press={press} pending={pending} />
      <div className="flex min-h-0 flex-1 max-lg:flex-col">
        <BoardProblem value={say}>
          {/* What did not work shows over the canvas only, not the talk. */}
          <div className="relative flex min-h-0 min-w-0 flex-1">
            {said && (
              <div className="absolute inset-x-4 top-4 z-10 rounded-xl bg-card shadow-card">
                <ProblemBox
                  title={t("explore.didNotWork")}
                  text={handOffProblem(said, t)}
                />
              </div>
            )}
            <Board
              page={data}
              attached={attached}
              onPick={(thing) => {
                setAttached((now) =>
                  now.includes(thing)
                    ? now.filter((one) => one !== thing)
                    : [...now, thing],
                );
              }}
            />
          </div>
        </BoardProblem>
        <BoardProblem value={say}>
          <TalkPanel
            page={data}
            attached={attached}
            onSent={() => {
              setAttached([]);
            }}
            onDetach={(thing) => {
              setAttached((now) => now.filter((one) => one !== thing));
            }}
          />
        </BoardProblem>
      </div>
    </div>
  );
}

// A button of the top bar: its work runs (the button shows busy), what did
// not work is said over the canvas. Handed off or dropped, it is done: back
// to the explorations; kept for later, it stays open here, with Build now.
function usePress(id: string, say: (text: string | null) => void) {
  const navigate = useNavigate();
  const [pending, setPending] = useState<string | null>(null);
  const press = (path: string, body: object) => {
    say(null);
    // Split it is a hand-off too, but its own button spins.
    setPending("split" in body ? "split" : path);
    post<{ later?: boolean }>(`/api/kobble/explorations/${path}`, {
      id,
      ...body,
    })
      .then((answer) => {
        const handed = path === "hand-off" && answer.later !== true;
        if (handed || path === "drop") void navigate("/explore");
      })
      .catch((error: unknown) => {
        say(messageOf(error));
      })
      .finally(() => {
        setPending(null);
      });
  };
  return { press, pending };
}

// Handed off or dropped while open (by the kobold too), it closes: back to
// the explorations.
function useClosed(status: string | undefined): void {
  const was = useRef(status);
  const navigate = useNavigate();
  useEffect(() => {
    const open = (one: string | undefined) =>
      one === "waiting" || one === "exploring" || one === "later";
    if (open(was.current) && status && !open(status)) void navigate("/explore");
    was.current = status;
  }, [status, navigate]);
}

// Hand off the agreed prototype, or, without one (an idea that changes no
// screen), the board's agreed choices and notes; off, with the reason in
// words beside it, until the board has them; busy while it is handed off,
// also after the page was opened again.
function HandOffButton({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { board } = page;
  const agreed = board.things.find(
    (one) => one.kind === "prototype" && one.agreed,
  );
  const key = agreed?.kind === "prototype" ? agreed.key : "";
  // What the board still lacks, said next to the button: a switched-off
  // button shows no tooltip, so the words are on the page. Prototypes never
  // made are left out, as the server leaves them out.
  const planned = (["product", "uiux", "tech"] as const).some((area) =>
    page.card?.[area].some((one) => one.agreed),
  );
  const missing = handOffMissing(board.things, page.unmade, planned);
  const busy =
    pending === "hand-off" || (page.handingOff !== null && pending !== "split");
  const handOffWords = key
    ? t("explore.handOff", { key })
    : t("explore.handOffBoard");
  return (
    <>
      {missing && !busy && (
        <span
          id="hand-off-missing"
          className="max-w-[320px] text-xs leading-snug text-muted-foreground"
        >
          {t(`explore.handOffMissing.${missing}`)}
        </span>
      )}
      <Button
        size="pill-sm"
        busy={busy}
        disabled={
          missing !== null || pending !== null || page.handingOff !== null
        }
        aria-describedby={missing ? "hand-off-missing" : undefined}
        onClick={() => {
          press("hand-off", {});
        }}
      >
        <Send aria-hidden />
        {busy ? t("explore.handingOff") : handOffWords}
      </Button>
    </>
  );
}

function TopBar({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  // The button whose work runs now.
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const { exploration } = page;
  const open = ["waiting", "exploring"].includes(exploration.status);
  return (
    <div className="flex flex-wrap items-center gap-3 border-b border-border bg-card px-6 py-4">
      <Link
        to="/explore"
        className="inline-flex items-center gap-1 text-[13px] font-semibold text-blue"
      >
        <ChevronLeft aria-hidden className="size-[15px]" strokeWidth={2.2} />
        {t("shell.pages.explore")}
      </Link>
      <span className="text-[12.5px] text-muted-foreground">/</span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold">
        {exploration.title}
      </span>
      {exploration.status === "later" && (
        <KeptForLater page={page} press={press} pending={pending} />
      )}
      {open ? (
        <>
          <PlanButton page={page} />
          <Button
            variant="ring"
            size="pill-sm"
            busy={pending === "drop"}
            disabled={pending !== null}
            onClick={() => {
              press("drop", {});
            }}
          >
            <Archive aria-hidden />
            {pending === "drop" ? t("explore.dropping") : t("explore.drop")}
          </Button>
          <HandOffButton page={page} press={press} pending={pending} />
          {page.handingOff && <HandingOff handing={page.handingOff} />}
        </>
      ) : (
        exploration.status !== "later" && (
          <span className="inline-flex h-[22px] items-center rounded-md bg-wash px-2.5 text-xs font-medium text-wash-foreground">
            {exploration.work
              ? t("explore.handedOffAs", { number: exploration.work })
              : t("explore.dropped")}
          </span>
        )
      )}
    </div>
  );
}

// Kept for later: the estimate, Keep exploring (to make it smaller) and
// Build now (the card goes to To do, from the spec already written).
function KeptForLater({
  page,
  press,
  pending,
}: Readonly<{
  page: Page;
  press: (path: string, body: object) => void;
  pending: string | null;
}>) {
  const t = useTranslation().t;
  const kept = page.exploration.later;
  const busy =
    pending === "hand-off" || (page.handingOff !== null && pending !== "split");
  return (
    <>
      {kept && (
        <span className="max-w-[340px] text-xs leading-snug text-muted-foreground">
          {t("explore.keptLater", { span: spanWords(kept.estimate, t) })}
        </span>
      )}
      <Button
        variant="ring"
        size="pill-sm"
        busy={pending === "explore-again"}
        disabled={pending !== null || busy}
        onClick={() => {
          press("explore-again", {});
        }}
      >
        <Lightbulb aria-hidden />
        {t("explore.exploreAgain")}
      </Button>
      <SplitButton
        parts={kept?.parts?.length ?? 0}
        busy={pending === "split"}
        disabled={pending !== null || page.handingOff !== null}
        onPress={() => {
          press("hand-off", { split: true });
        }}
      />
      <Button
        size="pill-sm"
        busy={busy}
        disabled={pending !== null || busy}
        onClick={() => {
          press("hand-off", {});
        }}
      >
        <Hammer aria-hidden />
        {busy ? t("explore.buildingNow") : t("explore.buildNow")}
      </Button>
      {page.handingOff && <HandingOff handing={page.handingOff} />}
    </>
  );
}
