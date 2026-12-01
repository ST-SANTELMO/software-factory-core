// Where an arrow between two boxes meets each of them: on the line between
// their middles, at the box's edge, and on which side. So an arrow leaves a
// box on the side facing the other one, whichever way they lie, instead of
// always right side out and left side in (React Flow's floating edges).

type Rect = { x: number; y: number; width: number; height: number };
export type Side = "top" | "right" | "bottom" | "left";

const middle = (box: Rect) => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

// The point on `box`'s edge on the way to the middle of `other`.
function meeting(box: Rect, other: Rect) {
  const w = box.width / 2;
  const h = box.height / 2;
  const from = middle(box);
  const to = middle(other);
  const xx = (to.x - from.x) / (2 * w) - (to.y - from.y) / (2 * h);
  const yy = (to.x - from.x) / (2 * w) + (to.y - from.y) / (2 * h);
  const a = 1 / (Math.abs(xx) + Math.abs(yy) || 1);
  return {
    x: w * (a * xx + a * yy) + from.x,
    y: h * (-a * xx + a * yy) + from.y,
  };
}

// Which side of the box a point on its edge is on.
function sideOf(box: Rect, point: { x: number; y: number }): Side {
  const near = 1;
  if (point.x <= box.x + near) return "left";
  if (point.x >= box.x + box.width - near) return "right";
  if (point.y <= box.y + near) return "top";
  return "bottom";
}

export function floatingEnds(source: Rect, target: Rect) {
  const start = meeting(source, target);
  const end = meeting(target, source);
  return {
    sx: start.x,
    sy: start.y,
    tx: end.x,
    ty: end.y,
    sourceSide: sideOf(source, start),
    targetSide: sideOf(target, end),
  };
}
