// The build line as a React Flow chart (flow-layout.ts places it): the steps
// left to right under their phases, the fixers under the steps they fix,
// red dashed arrows for what a failure does, and a legend. Choosing a step
// opens what it is over the chart (flow-step-panel.tsx).

import "@xyflow/react/dist/style.css";

import {
  Controls,
  type Edge,
  MarkerType,
  type Node,
  type NodeProps,
  ReactFlow,
  type ReactFlowInstance,
} from "@xyflow/react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";

import type { FlowPhase, FlowView } from "@/api/schemas/flow";

import { Dot, type DotNode } from "./flow-dot";
import {
  type FlowLayout,
  flowLayout,
  FROM_TODO,
  NODE_WIDTH,
  PHASE_Y,
} from "./flow-layout";

type PhaseNode = Node<{ phase: FlowPhase; width: number }, "phase">;

function PhaseName({ data }: NodeProps<PhaseNode>) {
  const t = useTranslation().t;
  return (
    <div
      style={{ width: data.width }}
      className="border-b border-border-soft pb-1 text-[10.5px] font-semibold tracking-wider text-faint uppercase"
    >
      {t(`factory.flow.phases.${data.phase}`)}
    </div>
  );
}

const TYPES = { dot: Dot, phase: PhaseName };

const STILL = { draggable: false, selectable: false } as const;

function nodesOf(
  layout: FlowLayout,
  names: (id: string) => string | null,
  chosen: string | null,
  t: TFunction,
): Node[] {
  const phases: PhaseNode[] = layout.phases.map((span) => ({
    id: `phase-${span.phase}`,
    type: "phase",
    position: { x: span.from, y: PHASE_Y },
    data: { phase: span.phase, width: span.to - span.from },
    ...STILL,
  }));
  const dots: DotNode[] = layout.spots.map((spot) => ({
    id: spot.id,
    type: "dot",
    position: { x: spot.x, y: spot.y },
    data: {
      step: spot.step,
      name: t(
        spot.id === FROM_TODO
          ? "factory.columns.todo"
          : "factory.columns.review",
      ),
      from:
        spot.step && spot.step.by !== "factory" ? names(spot.step.by) : null,
      chosen: spot.id === chosen,
    },
    ...STILL,
  }));
  return [...phases, ...dots];
}

function edgesOf(layout: FlowLayout): Edge[] {
  return layout.links.map((link) => ({
    id: `${link.from}-${link.to}`,
    source: link.from,
    target: link.to,
    sourceHandle: `${link.out}-out`,
    targetHandle: `${link.into}-in`,
    type: "smoothstep",
    pathOptions: {
      borderRadius: 12,
      ...(link.offset ? { offset: link.offset } : {}),
    },
    ...(link.label ? { label: link.label } : {}),
    labelStyle: {
      fontSize: 10.5,
      ...(link.fail ? { fill: "var(--destructive)" } : {}),
    },
    labelBgPadding: [3, 1] as [number, number],
    style: link.fail
      ? { stroke: "var(--destructive)", strokeDasharray: "4 3", opacity: 0.6 }
      : {},
    markerEnd: { type: MarkerType.ArrowClosed, width: 12, height: 12 },
  }));
}

// Shown as large as the chart's width allows, never smaller than readable
// (then it scrolls sideways), and in the middle from top to bottom.
function fitted(flow: ReactFlowInstance, nodes: Node[], box: HTMLElement) {
  const right = Math.max(...nodes.map((node) => node.position.x + NODE_WIDTH));
  const { width, height } = box.getBoundingClientRect();
  const zoom = Math.min(1, Math.max(0.85, (width - 32) / (right + 16)));
  void flow.setViewport({
    x: 16,
    y: (height - 320 * zoom) / 2 + 70 * zoom,
    zoom,
  });
}

export function FlowChart({
  view,
  names,
  chosen,
  onChoose,
  box,
}: Readonly<{
  view: FlowView;
  names: (id: string) => string | null;
  chosen: string | null;
  onChoose: (id: string | null) => void;
  box: () => HTMLElement | null;
}>) {
  const t = useTranslation().t;
  const layout = flowLayout(view);
  const nodes = nodesOf(layout, names, chosen, t);
  return (
    <ReactFlow
      nodes={nodes}
      edges={edgesOf(layout)}
      nodeTypes={TYPES}
      onInit={(flow) => {
        const element = box();
        if (element) fitted(flow, nodes, element);
      }}
      onNodeClick={(_event, node) => {
        if (node.type === "dot" && (node as DotNode).data.step)
          onChoose(node.id);
      }}
      onPaneClick={() => {
        onChoose(null);
      }}
      nodesConnectable={false}
      nodesDraggable={false}
      elementsSelectable={false}
      edgesFocusable={false}
      panOnScroll
      zoomOnScroll={false}
      minZoom={0.4}
      maxZoom={1.4}
      proOptions={{ hideAttribution: true }}
      aria-label={t("factory.flow.title")}
      style={
        {
          "--xy-background-color": "transparent",
          "--xy-edge-stroke-default": "var(--arrow)",
          "--xy-edge-label-background-color-default": "var(--card)",
          "--xy-edge-label-color-default": "var(--muted-foreground)",
        } as React.CSSProperties
      }
    >
      <Controls showInteractive={false} />
    </ReactFlow>
  );
}
