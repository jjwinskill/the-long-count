/** Shapes on the table, in the layout's own pixels. Angles are in degrees, clockwise. */

export interface Point {
  x: number;
  y: number;
}

/** A rectangle by its middle, turned around that middle. */
export interface Box extends Point {
  w: number;
  h: number;
  angle: number;
}

/** A rectangle by its corner, never turned. For the parts of the screen kept free for buttons. */
export interface Area extends Point {
  w: number;
  h: number;
}

export function turn({ x, y }: Point, angle: number): Point {
  const radians = (angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  return { x: x * cos - y * sin, y: x * sin + y * cos };
}

export function boxOf({ x, y, w, h }: Area): Box {
  return { x: x + w / 2, y: y + h / 2, w, h, angle: 0 };
}

export function corners({ x, y, w, h, angle }: Box): Point[] {
  return [
    { x: -w / 2, y: -h / 2 },
    { x: w / 2, y: -h / 2 },
    { x: w / 2, y: h / 2 },
    { x: -w / 2, y: h / 2 },
  ].map((corner) => {
    const turned = turn(corner, angle);
    return { x: x + turned.x, y: y + turned.y };
  });
}

/** Whether two turned rectangles share any ground. Touching edges don't count. */
export function overlap(one: Box, other: Box): boolean {
  // Most pairs are nowhere near each other, and this is much quicker than looking closely.
  const reach = (one.w + one.h + other.w + other.h) / 2;
  if (Math.abs(one.x - other.x) > reach || Math.abs(one.y - other.y) > reach) return false;
  const a = corners(one);
  const b = corners(other);
  // Two rectangles are apart exactly when a line along one of their sides can separate them.
  return [one.angle, one.angle + 90, other.angle, other.angle + 90].every((angle) => {
    const along = turn({ x: 1, y: 0 }, angle);
    const [lowA, highA] = spread(a, along);
    const [lowB, highB] = spread(b, along);
    return lowA < highB - 0.001 && lowB < highA - 0.001;
  });
}

function spread(points: readonly Point[], along: Point): [number, number] {
  const places = points.map(({ x, y }) => x * along.x + y * along.y);
  return [Math.min(...places), Math.max(...places)];
}

/** Whether a point is inside a closed shape made of straight lines. */
export function inside({ x, y }: Point, shape: readonly Point[]): boolean {
  let within = false;
  shape.forEach((to, index) => {
    const from = shape.at(index - 1)!;
    if (from.y > y === to.y > y) return;
    if (x < ((to.x - from.x) * (y - from.y)) / (to.y - from.y) + from.x) within = !within;
  });
  return within;
}
