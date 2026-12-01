// The plan as a spec to read, over the whole page: what the builder will
// get as its issue, written by Doodle while the team talks. A bar on top
// (back to the board, the estimate, Copy for GitHub, Looks right), the
// parts on the left to jump to, and the spec itself: the problem, Product,
// UI/UX, Tech and Testing, each with its lines and Doodle's pictures, and
// the decisions with their trade-offs. Mermaid pictures, so the issue
// shows them the same way (GitHub draws Mermaid). Esc goes back.

import { ArrowLeft, Check, Copy } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import type { ExplorationPage } from "@/api/client";
import { Markdown } from "@/components/markdown";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { useBoardDo } from "./board/frame";
import { spanWords } from "./later-row";
import { decisionsOf, SpecDecisions } from "./spec-decisions";
import { SpecNav } from "./spec-nav";
import { AREAS, HEADING, SpecPart } from "./spec-part";

export function SpecView({
  page,
  onClose,
}: Readonly<{ page: ExplorationPage; onClose: () => void }>) {
  const t = useTranslation().t;
  const { card, exploration } = page;
  const act = useBoardDo(exploration.id);
  const [chosen, choose] = useState<string | null>(null);
  const open = ["waiting", "exploring"].includes(exploration.status);
  const decisions = decisionsOf(page.board.things);
  return (
    <Dialog
      open
      onOpenChange={(now) => {
        if (!now) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none data-[state=open]:zoom-in-100"
      >
        <SpecBar page={page} onClose={onClose} open={open} />
        <div className="flex min-h-0 flex-1 overflow-y-auto">
          <SpecNav card={card} decisions={decisions.length > 0} />
          <article className="mx-auto grid w-full max-w-[780px] content-start gap-10 px-4 py-8 sm:px-8">
            <header className="grid gap-2">
              <DialogTitle className="text-[26px] font-semibold tracking-tight">
                {exploration.title}
              </DialogTitle>
              <DialogDescription asChild>
                <div className="text-[15px] text-foreground-2">
                  <Markdown
                    text={exploration.problem || t("explore.card.about")}
                  />
                </div>
              </DialogDescription>
            </header>
            {AREAS.map((area) => (
              <SpecPart
                key={area}
                area={area}
                card={card}
                open={open}
                chosen={chosen}
                onChoose={choose}
                act={act}
              />
            ))}
            {decisions.length > 0 && (
              <section id="spec-decisions" className="grid gap-3">
                <h2 className={HEADING}>{t("explore.card.decisions")}</h2>
                <SpecDecisions choices={decisions} />
              </section>
            )}
          </article>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// The bar on top: back to the board, the estimate, and what can be done.
function SpecBar({
  page,
  onClose,
  open,
}: Readonly<{ page: ExplorationPage; onClose: () => void; open: boolean }>) {
  const t = useTranslation().t;
  const act = useBoardDo(page.exploration.id);
  const [copied, setCopied] = useState(false);
  const { card, spec } = page;
  const proposed = (["product", "uiux", "tech"] as const)
    .flatMap((area) => card?.[area] ?? [])
    .filter((one) => !one.agreed)
    .map((one) => one.id);
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-line-soft bg-card px-4 py-3 sm:px-6">
      <Button variant="ghost" size="pill-sm" onClick={onClose}>
        <ArrowLeft aria-hidden />
        {t("explore.card.back")}
      </Button>
      <span className="text-[12.5px] text-muted-foreground">
        {card?.estimate
          ? t("explore.card.estimate", { span: spanWords(card.estimate, t) })
          : t("explore.card.noEstimate")}
      </span>
      <span className="ml-auto flex gap-2">
        {spec && (
          <Button
            variant="ring"
            size="pill-sm"
            onClick={() =>
              navigator.clipboard.writeText(spec).then(() => {
                setCopied(true);
              })
            }
          >
            {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
            {copied ? t("explore.card.copied") : t("explore.card.copy")}
          </Button>
        )}
        {open && proposed.length > 0 && (
          <Button
            size="pill-sm"
            onClick={() =>
              act("card", { do: { act: "agree", lines: proposed } })
            }
          >
            {t("explore.card.looksRight")}
          </Button>
        )}
      </span>
    </div>
  );
}
