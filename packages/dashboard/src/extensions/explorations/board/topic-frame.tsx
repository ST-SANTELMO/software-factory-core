// A group on the board: a named, lightly tinted area behind the things
// Doodle put under one topic. Drawn under them, never dragged or picked:
// the things inside are.

import type { Node, NodeProps } from "@xyflow/react";

export type TopicNode = Node<{ title: string }, "topic">;

export function TopicFrame({ data, width, height }: NodeProps<TopicNode>) {
  return (
    <section
      aria-label={data.title}
      style={{ width, height }}
      className="pointer-events-none rounded-[24px] border border-line-soft bg-[rgb(20_24_36/0.035)]"
    >
      <h3 className="truncate px-5 pt-3 text-[17px] font-semibold tracking-tight text-foreground">
        {data.title}
      </h3>
    </section>
  );
}

// The frames as nodes of the board, under its things.
export function topicNodes(
  frames: {
    id: string;
    title: string;
    x: number;
    y: number;
    width: number;
    height: number;
  }[],
): TopicNode[] {
  return frames.map((frame) => ({
    id: frame.id,
    type: "topic",
    position: { x: frame.x, y: frame.y },
    width: frame.width,
    height: frame.height,
    data: { title: frame.title },
    draggable: false,
    selectable: false,
    focusable: false,
    zIndex: -1,
  }));
}
