// A sticky note on the board: a small square of colour with a few words,
// no frame and no badge, like a note on a whiteboard. Doodle's are yellow,
// the team's own blue. Dragged anywhere on it.

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  doodle: "bg-[#fff3b0] text-[#3d3510]",
  yours: "bg-[#dcebff] text-[#14284a]",
} as const;

export function Sticky({
  tone,
  label,
  corner,
  faded = false,
  className,
  children,
  ...rest
}: Readonly<
  {
    tone: keyof typeof TONES;
    label: string;
    // Small buttons in its top right corner, shown on hover.
    corner?: ReactNode;
    // Taken in by Doodle already.
    faded?: boolean;
    className?: string;
    children: ReactNode;
  } & Omit<React.HTMLAttributes<HTMLElement>, "className" | "children">
>) {
  return (
    <article
      aria-label={label}
      {...rest}
      className={cn(
        "group/sticky relative flex min-h-[96px] w-[176px] cursor-grab flex-col rounded-[4px] px-3 pt-3 pb-2.5 text-left text-[13.5px] leading-snug font-medium shadow-[0_1px_1px_rgb(20_24_36/0.06),0_6px_14px_-8px_rgb(20_24_36/0.3)] transition-[opacity,box-shadow,transform] duration-200 hover:-translate-y-0.5 active:cursor-grabbing",
        TONES[tone],
        className,
      )}
    >
      <div className={cn("break-words", faded && "opacity-60")}>{children}</div>
      {corner && (
        <span className="absolute top-1 right-1 flex items-center gap-0.5 opacity-0 transition-opacity group-hover/sticky:opacity-100 focus-within:opacity-100">
          {corner}
        </span>
      )}
    </article>
  );
}
