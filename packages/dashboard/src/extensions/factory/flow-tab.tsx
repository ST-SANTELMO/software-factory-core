// Factory › Flow: the build line of the installed extensions, as a chart
// with a legend (agent, runner, can stop and ask), and what a chosen step is
// over it. For now the builder still works a card in one long session: the
// line is where it is moving to, and the tab says so.

import { ReactFlowProvider } from "@xyflow/react";
import { Bot, Cog, Hand, Info } from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";

import type { FactoryState } from "@/api/client";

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

export function FlowTab({ state }: Readonly<{ state: FactoryState }>) {
  const t = useTranslation().t;
  const box = useRef<HTMLDivElement>(null);
  const [chosen, choose] = useState<string | null>(null);
  const view = state.flow;
  const nameOf = (id: string) =>
    state.addOns.find((one) => one.id === id)?.name ?? id;
  const step = [...view.line, ...view.fixers].find((one) => one.id === chosen);
  return (
    <div className="grid gap-3">
      <p className="flex items-start gap-2 text-[13px] text-muted-foreground">
        <Info aria-hidden className="mt-0.5 size-4 flex-none" />
        {t("factory.flow.about")}
      </p>
      <div
        ref={box}
        className="relative overflow-hidden rounded-2xl border border-border-soft bg-card"
        style={{ height: "calc(100vh - 230px)", minHeight: 480 }}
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
