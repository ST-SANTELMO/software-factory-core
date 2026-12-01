// Lays out a board by topic: the things of one group are packed together
// (ELK's rectangle packing, close to a square, in their order), each group
// becomes one box with room for its title, and the groups and the loose
// things are then laid out along their arrows (layout.ts). An arrow into a
// group's thing counts as an arrow into the group. Boxes a person placed
// stay where they are (around-placed.ts) and are never in a group's box.

import { aroundPlaced } from "./around-placed.ts";
import { arrange, type Box } from "./layout.ts";
import { layoutKernel } from "./layout-kernel.ts";

type Point = { x: number; y: number };

export type GroupedBox = Box & {
  group?: string;
  // Where a person put it.
  place?: Point | null;
};

export type Frame = {
  id: string;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

// Room inside a group's frame: around its things, and above them for its
// title.
export const FRAME = { pad: 20, title: 48, gap: 16 };

// The things of one group, packed: where each goes from the group's
// corner, and how big they are together.
async function pack(boxes: Box[]) {
  const graph = await (
    await layoutKernel()
  ).layout({
    id: "group",
    layoutOptions: {
      "elk.algorithm": "rectpacking",
      "elk.aspectRatio": "1.4",
      "elk.spacing.nodeNode": String(FRAME.gap),
      "elk.padding": "[top=0,left=0,bottom=0,right=0]",
    },
    children: boxes.map((box) => ({ ...box })),
  });
  const children = graph.children ?? [];
  const places = new Map<string, Point>(
    children.map((child) => [child.id, { x: child.x ?? 0, y: child.y ?? 0 }]),
  );
  const edge = (side: (child: (typeof children)[number]) => number) =>
    Math.max(0, ...children.map(side));
  return {
    places,
    width: edge((child) => (child.x ?? 0) + child.width),
    height: edge((child) => (child.y ?? 0) + child.height),
  };
}

export const frameId = (title: string) => `group:${title}`;

// The groups, in the order their first thing comes.
function groupsOf(boxes: GroupedBox[]): Map<string, Box[]> {
  const groups = new Map<string, Box[]>();
  for (const box of boxes) {
    if (!box.group || box.place) continue;
    groups.set(box.group, [...(groups.get(box.group) ?? []), box]);
  }
  return groups;
}

// The arrows between the top-level boxes: a group's things stand for their
// group; arrows inside one group, and twice the same, are left out.
function topArrows(
  arrows: { id: string; source: string; target: string }[],
  owner: (id: string) => string,
) {
  const seen = new Set<string>();
  return arrows.flatMap((arrow) => {
    const source = owner(arrow.source);
    const target = owner(arrow.target);
    const key = `${source}>${target}`;
    if (source === target || seen.has(key)) return [];
    seen.add(key);
    return [{ id: arrow.id, source, target }];
  });
}

// Where each box's top left corner goes, and the frames of the groups.
export async function arrangeGroups(
  boxes: GroupedBox[],
  arrows: { id: string; source: string; target: string }[],
): Promise<{ places: Map<string, Point>; frames: Frame[] }> {
  const groups = groupsOf(boxes);
  const packed = new Map<string, Awaited<ReturnType<typeof pack>>>();
  for (const [title, inside] of groups) packed.set(title, await pack(inside));
  const ownerOf = new Map<string, string>();
  for (const [title, inside] of groups)
    for (const box of inside) ownerOf.set(box.id, frameId(title));
  const owner = (id: string) => ownerOf.get(id) ?? id;
  const top: Box[] = [
    ...boxes.filter((box) => !ownerOf.has(box.id)),
    ...[...packed].map(([title, one]) => ({
      id: frameId(title),
      width: Math.max(one.width + 2 * FRAME.pad, 200),
      height: one.height + FRAME.pad + FRAME.title,
    })),
  ];
  const laidOut = await arrange(top, topArrows(arrows, owner));
  const placed = new Map(
    boxes.flatMap((box) => (box.place ? [[box.id, box.place] as const] : [])),
  );
  const at = aroundPlaced(top, laidOut, placed);
  const places = new Map(at);
  const frames: Frame[] = [];
  for (const [title, one] of packed) {
    const id = frameId(title);
    const corner = at.get(id) ?? { x: 0, y: 0 };
    const size = top.find((box) => box.id === id);
    frames.push({
      id,
      title,
      ...corner,
      width: size?.width ?? 0,
      height: size?.height ?? 0,
    });
    for (const [thing, inner] of one.places)
      places.set(thing, {
        x: corner.x + FRAME.pad + inner.x,
        y: corner.y + FRAME.title + inner.y,
      });
    places.delete(id);
  }
  return { places, frames };
}
