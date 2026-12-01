// An arrow on the board that meets each thing on the side facing the other
// (floating-edge.ts), with its short label, so arrows between packed things
// in a group neither loop round nor cross the cards.

import {
  BaseEdge,
  type EdgeProps,
  getBezierPath,
  type InternalNode,
  Position,
  useInternalNode,
} from "@xyflow/react";

import { floatingEnds, type Side } from "@/lib/floating-edge";

const POSITIONS: Record<Side, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
};

function rectOf(node: InternalNode) {
  return {
    ...node.internals.positionAbsolute,
    width: node.measured.width ?? 0,
    height: node.measured.height ?? 0,
  };
}

export function FloatingEdge({
  id,
  source,
  target,
  label,
  style,
  markerEnd,
}: EdgeProps) {
  const from = useInternalNode(source);
  const to = useInternalNode(target);
  if (!from || !to) return null;
  const ends = floatingEnds(rectOf(from), rectOf(to));
  const [path, labelX, labelY] = getBezierPath({
    sourceX: ends.sx,
    sourceY: ends.sy,
    sourcePosition: POSITIONS[ends.sourceSide],
    targetX: ends.tx,
    targetY: ends.ty,
    targetPosition: POSITIONS[ends.targetSide],
  });
  return (
    <BaseEdge
      id={id}
      path={path}
      label={label}
      labelX={labelX}
      labelY={labelY}
      style={style}
      markerEnd={markerEnd}
    />
  );
}
