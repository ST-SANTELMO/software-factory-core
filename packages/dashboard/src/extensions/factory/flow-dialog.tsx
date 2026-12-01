// "How it builds", in the Factory's header: the build line of the installed
// extensions in a large dialog (/build/flow), as a chart with a legend
// (agent, runner, can stop and ask), and what a chosen step is over it. For
// now the builder still works a card in one long session: the line is where
// it is moving to, and the dialog says so.

import { ReactFlowProvider } from "@xyflow/react";
import { Bot, Cog, Hand, Info, Workflow } from "lucide-react";
import { useNavigate } from "react-router";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryState } from "@/api/client";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";

import { FlowChart } from "./flow-chart";
import { FlowStepPanel } from "./flow-step-panel";

function Legend() {
  const t = useTranslation().t;
  const item = "inline-flex items-center gap-1.5";
  const mark = "grid size-5 place-items-center [&_svg]:size-3";
  return (
    <div className="absolute top-3 right-4 z-10 flex flex-wrap gap-4 rounded-lg bg-card/90 px-2 py-1 text-[11.5px] text-muted-foreground">
      <span className={item}>
        <span className={`${mark} rounded-full bg-wash-foreground text-white`}>
          <Bot aria-hidden />
        </span>
        {t("factory.flow.legend.agent")}
      </span>
      <span className={item}>
        <span
          className={`${mark} rounded-md border border-border bg-ground text-foreground`}
        >
          <Cog aria-hidden />
        </span>
        {t("factory.flow.legend.runner")}
      </span>
      <span className={item}>
        <span
          className={`${mark} rounded-full bg-card text-warning shadow-card`}
        >
          <Hand aria-hidden />
        </span>
        {t("factory.flow.legend.asks")}
      </span>
    </div>
  );
}

function FlowLine({ state }: Readonly<{ state: FactoryState }>) {
  const t = useTranslation().t;
  const box = useRef<HTMLDivElement>(null);
  const [chosen, choose] = useState<string | null>(null);
  const view = state.flow;
  const nameOf = (id: string) =>
    state.addOns.find((one) => one.id === id)?.name ?? id;
  const step = [...view.line, ...view.fixers].find((one) => one.id === chosen);
  return (
    <div className="grid gap-3">
      <DialogDescription className="flex items-start gap-2 text-[13px] text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 flex-none" />
        {t("factory.flow.about")}
      </DialogDescription>
      <div
        ref={box}
        className="relative overflow-hidden rounded-2xl border border-border-soft bg-card"
        style={{ height: "min(70vh, 640px)" }}
      >
        <Legend />
        <ReactFlowProvider>
          <FlowChart
            view={view}
            names={nameOf}
            chosen={chosen}
            onChoose={choose}
            box={() => box.current}
          />
        </ReactFlowProvider>
        {step && (
          <FlowStepPanel
            step={step}
            view={view}
            from={nameOf(step.by)}
            onClose={() => {
              choose(null);
            }}
          />
        )}
      </div>
    </div>
  );
}

// The button in the header, and the dialog it opens.
export function HowItBuilds({
  state,
  open,
}: Readonly<{ state: FactoryState; open: boolean }>) {
  const t = useTranslation().t;
  const navigate = useNavigate();
  return (
    <>
      <Button
        variant="ring"
        size="pill"
        onClick={() => {
          void navigate("/build/flow");
        }}
      >
        <Workflow aria-hidden className="size-4" />
        {t("factory.flow.open")}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(still) => {
          if (!still) void navigate("/build");
        }}
      >
        <DialogContent className="max-h-[92vh] gap-3 rounded-[20px] sm:max-w-[min(1280px,94vw)]">
          <DialogTitle className="flex items-center gap-2 text-[17px]">
            <Workflow aria-hidden className="size-[18px]" />
            {t("factory.flow.title")}
          </DialogTitle>
          <FlowLine state={state} />
        </DialogContent>
      </Dialog>
    </>
  );
}
