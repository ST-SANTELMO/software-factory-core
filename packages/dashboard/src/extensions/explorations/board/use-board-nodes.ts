// The board's things and arrows, kept in step with the page: things a
// person placed stay where they are; the others are laid out by topic, each
// group's things packed together in a named frame, and the groups and
// loose things left to right along the arrows (group-layout.ts), once each
// has been drawn and measured, and again whenever one comes, goes, changes
// size or group. Until then a thing is drawn invisibly. `arranged` counts
// the layouts, so the view can follow; `frames` are the groups' frames.

import { type Edge, useNodesState } from "@xyflow/react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import type { ExplorationPage } from "@/api/client";

import { arrangeGroups, type Frame } from "@/lib/group-layout";
import {
  edgesOf,
  nodesOf,
  ownedByPerson,
  shapeOf,
  type ThingNode,
} from "./nodes";

export function useBoardNodes(
  page: ExplorationPage,
  marks: { pointed: string | null; attached: string[] },
) {
  const [nodes, setNodes, onNodesChange] = useNodesState<ThingNode>([]);
  const edges = useMemo<Edge[]>(() => edgesOf(page), [page]);
  const latest = useRef({ nodes, edges });
  useLayoutEffect(() => {
    latest.current = { nodes, edges };
  });
  const [arranged, setArranged] = useState(0);
  const [frames, setFrames] = useState<Frame[]>([]);

  useEffect(() => {
    setNodes((earlier) => nodesOf(page, earlier, marks));
  }, [page, marks, setNodes]);

  const laid = nodes.filter((n) => !ownedByPerson(n));
  const shape = [
    ...laid.map(shapeOf),
    ...edges.map((e) => `${e.source}>${e.target}`),
  ].join("|");
  const measured =
    laid.length > 0 && laid.every((n) => n.measured?.height !== undefined);

  useEffect(() => {
    if (!measured) return;
    let stale = false;
    const rest = latest.current.nodes.filter((n) => !ownedByPerson(n));
    // In a group, its sticky notes come first, together.
    const first = (n: ThingNode) =>
      n.data.thing.kind === "note" && n.data.thing.group ? 0 : 1;
    const boxes = rest
      .toSorted((a, b) => first(a) - first(b))
      .map((n) => ({
        id: n.id,
        width: n.measured?.width ?? 0,
        height: n.measured?.height ?? 0,
        group: n.data.thing.group,
        place: n.data.thing.place,
      }));
    void arrangeGroups(boxes, latest.current.edges).then((laidOut) => {
      if (stale) return;
      const { places } = laidOut;
      setFrames(laidOut.frames);
      setNodes((now) =>
        now.map((n) => ({
          ...n,
          position: n.data.thing.place ?? places.get(n.id) ?? n.position,
          data: { ...n.data, placed: true },
        })),
      );
      setArranged((count) => count + 1);
    });
    return () => {
      stale = true;
    };
  }, [shape, measured, setNodes]);

  return { nodes, edges, onNodesChange, arranged, frames };
}
