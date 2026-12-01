// The card every thing on the board sits in: a soft outline (green on the
// prototype agreed to build); a bar on top to drag it by, with its kind,
// its title and what can be done with it (a prototype's Build this); a ring
// while the kobold points at it or a person attached it. Drawn invisibly
// until the board has laid it out.

import { Handle, Position } from "@xyflow/react";
import { GripVertical, X } from "lucide-react";
import { type ReactNode, use } from "react";
import { useTranslation } from "react-i18next";

import { messageOf, post } from "@/api/client";
import { cn } from "@/lib/utils";

import { KINDS } from "../kinds";
import { BoardProblem } from "./board-problem";
import { TakenIn, YoursTag } from "./mine/tags";
import { droppedCard, type ThingData } from "./nodes";

// What a person does on the board; why it did not work is said.
export function useBoardDo(exploration: string) {
  const say = use(BoardProblem);
  return (path: string, body: Record<string, unknown>) => {
    say(null);
    return post(`/api/kobble/explorations/${path}`, {
      id: exploration,
      ...body,
    }).catch((error: unknown) => {
      say(messageOf(error));
    });
  };
}

// A soft solid outline; green on the prototype agreed to build; blue for
// what the team put there themselves.
function outlineOf(
  agreed: boolean,
  tone: "card" | "note",
  yours: boolean,
): string {
  const ground = tone === "note" ? "bg-[#fffbea]" : "bg-card";
  if (agreed) return cn(ground, "border-[#12a594]");
  if (yours) return "border-blue/45 bg-wash";
  return cn(ground, tone === "note" ? "border-[#efe2a8]" : "border-line-soft");
}

// The person's own pictures and files can be taken off.
function RemoveButton({ data }: Readonly<{ data: ThingData }>) {
  const t = useTranslation().t;
  const { thing, page } = data;
  const act = useBoardDo(page.exploration.id);
  if (thing.by !== "person" || !droppedCard(thing)) return null;
  return (
    <button
      type="button"
      aria-label={t("explore.board.remove")}
      className="nodrag grid size-5 place-items-center rounded-full text-faint hover:text-foreground"
      onClick={() => {
        void act("board", { do: { act: "remove", id: thing.id } });
      }}
    >
      <X aria-hidden className="size-3.5" />
    </button>
  );
}

export function Frame({
  data,
  title,
  tag,
  tone = "card",
  glow = false,
  action,
  children,
}: Readonly<{
  data: ThingData;
  title?: string;
  // After the kind, in its badge: the prototype's letter.
  tag?: string;
  tone?: "card" | "note";
  // Glows while the kobold works on it (a prototype being made).
  glow?: boolean;
  // On its bar, on the right: what can be done with it.
  action?: ReactNode;
  children: ReactNode;
}>) {
  const t = useTranslation().t;
  const { thing, pointed, attached, placed } = data;
  const kindName = t(`explore.kinds.${thing.kind}`);
  // A picture or a file the team put there themselves.
  const yours = thing.by === "person" && droppedCard(thing);
  return (
    <article
      aria-label={title ? `${kindName}: ${title}` : kindName}
      className={cn(
        "group/thing grid gap-2 rounded-[14px] border p-3 text-left text-[13px] shadow-[0_1px_2px_rgb(20_24_36/0.04)] transition-[opacity,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-14px_rgb(20_24_36/0.35)]",
        outlineOf(thing.kind === "prototype" && thing.agreed, tone, yours),
        pointed && "ring-4 ring-blue/40",
        attached && "ring-2 ring-blue ring-offset-2",
        !placed && "opacity-0",
        glow && "border-blue/50 motion-safe:animate-making-glow",
      )}
    >
      <Handle type="target" position={Position.Left} className="opacity-0" />
      <FrameBar data={data} tag={tag} yours={yours} action={action} />
      {title && (
        <div className="text-[13.5px] font-semibold leading-snug">{title}</div>
      )}
      {children}
      <Handle type="source" position={Position.Right} className="opacity-0" />
    </article>
  );
}

// The bar on top of a card, to drag it by: its kind, who put it there, and
// its buttons.
function FrameBar({
  data,
  tag,
  yours,
  action,
}: Readonly<{
  data: ThingData;
  tag?: string;
  yours: boolean;
  action?: ReactNode;
}>) {
  const { thing } = data;
  return (
    <header className="thing-handle flex min-w-0 cursor-grab items-center gap-1.5 text-[12px] text-muted-foreground active:cursor-grabbing">
      <GripVertical
        aria-hidden
        className="-ml-1 size-3.5 flex-none text-faint opacity-0 transition-opacity group-hover/thing:opacity-100"
      />
      <KindBadge kind={thing.kind} tag={tag} />
      {yours && <YoursTag />}
      <span className="ml-auto flex items-center gap-1">
        {yours && thing.taken === true && <TakenIn />}
        {action}
        <RemoveButton data={data} />
      </span>
    </header>
  );
}

function KindBadge({
  kind,
  tag,
}: Readonly<{ kind: ThingData["thing"]["kind"]; tag?: string }>) {
  const t = useTranslation().t;
  const { Icon, tint } = KINDS[kind];
  const name = t(`explore.kinds.${kind}`);
  return (
    <span
      className={cn(
        "inline-flex h-5 flex-none items-center gap-1 rounded-full px-1.5 text-[11px] font-medium",
        tint,
      )}
    >
      <Icon aria-hidden className="size-3" />
      {tag ? `${name} ${tag}` : name}
    </span>
  );
}
