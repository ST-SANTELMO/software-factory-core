// A step on the Flow chart: its icon in a solid circle for an agent step
// (Claude Code following a skill), in a grey square for a runner step (the
// factory's own code), with its name and its skill under it. A hand on it
// says the builder can stop there and ask; an extension's step says which
// extension adds it. To do and Review are plain grey circles.

import { Handle, type Node, type NodeProps, Position } from "@xyflow/react";
import {
  BookMarked,
  Code,
  Eye,
  GitCompareArrows,
  GitMerge,
  GitPullRequest,
  Hand,
  Inbox,
  ListChecks,
  type LucideIcon,
  Sparkles,
  SquareKanban,
  UserRound,
  Wrench,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import type { FlowIcon, FlowStep } from "@/api/schemas/flow";
import { cn } from "@/lib/utils";

import { asksOwner, DOT, NODE_WIDTH, type Side } from "./flow-layout";

const ICONS: Record<FlowIcon, LucideIcon> = {
  inbox: Inbox,
  merge: GitMerge,
  conflict: GitCompareArrows,
  code: Code,
  sparkles: Sparkles,
  checks: ListChecks,
  wrench: Wrench,
  eye: Eye,
  person: UserRound,
  book: BookMarked,
  "pull-request": GitPullRequest,
};

export type DotData = {
  step: FlowStep | null;
  // For To do and Review, their name.
  name: string;
  // The extension that adds the step, when it is not Factory.
  from: string | null;
  chosen: boolean;
};
export type DotNode = Node<DotData, "dot">;

const SIDES: Record<Side, Position> = {
  t: Position.Top,
  b: Position.Bottom,
  l: Position.Left,
  r: Position.Right,
};
const INSET = (NODE_WIDTH - DOT) / 2;
// Each side takes arrows in and sends them out.
const ENDS = [
  { type: "target", end: "in" },
  { type: "source", end: "out" },
] as const;
const HANDLE = "!size-1 !min-h-0 !min-w-0 !border-0 !bg-transparent";

// The arrows meet the circle at its sides and top; one below leaves from
// under the step's words.
function placeOf(side: Side) {
  if (side === "l") return { top: DOT / 2, left: INSET };
  if (side === "r") return { top: DOT / 2, right: INSET, left: "auto" };
  return undefined;
}

function Handles() {
  return (Object.keys(SIDES) as Side[]).map((side) => (
    <span key={side}>
      {ENDS.map(({ type, end }) => (
        <Handle
          key={type}
          id={`${side}-${end}`}
          type={type}
          position={SIDES[side]}
          isConnectable={false}
          className={HANDLE}
          style={placeOf(side)}
        />
      ))}
    </span>
  ));
}

function Shape({ step }: Readonly<{ step: FlowStep | null }>) {
  const Icon = step ? ICONS[step.icon] : SquareKanban;
  return (
    <span
      style={{ width: DOT, height: DOT }}
      className={cn(
        "relative grid place-items-center border",
        !step &&
          "rounded-full border-transparent bg-ground text-muted-foreground",
        step?.who === "agent" &&
          "rounded-full border-wash-foreground bg-wash-foreground text-white",
        step?.who === "runner" &&
          "rounded-lg border-border bg-ground text-foreground",
      )}
    >
      <Icon aria-hidden className="size-5" strokeWidth={1.75} />
      {step && asksOwner(step) && (
        <span className="absolute -top-1 -right-1 grid size-5 place-items-center rounded-full bg-card text-warning shadow-card">
          <Hand aria-hidden className="size-3" />
        </span>
      )}
    </span>
  );
}

export function Dot({ data }: NodeProps<DotNode>) {
  const t = useTranslation().t;
  const { step } = data;
  return (
    <div
      style={{ width: NODE_WIDTH }}
      className={cn(
        "grid justify-items-center gap-1.5 text-center",
        step && "cursor-pointer",
      )}
    >
      <span
        className={cn(
          "rounded-xl",
          data.chosen && "ring-2 ring-foreground/25 ring-offset-2",
        )}
      >
        <Shape step={step} />
      </span>
      <span className="text-xs leading-tight font-medium">
        {step?.name ?? data.name}
      </span>
      {step?.skill && (
        <span className="-mt-1 font-mono text-[10px] text-wash-foreground">
          {step.skill}
        </span>
      )}
      {data.from && (
        <span className="-mt-0.5 rounded bg-ground px-1.5 text-[10px] font-medium text-muted-foreground">
          {t("factory.flow.from", { extension: data.from })}
        </span>
      )}
      <Handles />
    </div>
  );
}
