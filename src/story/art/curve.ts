/**
 * Lines for the art kit. Everything in the scenes is drawn from lists of points, written as text:
 * `'0,0 40,-20 80,0*'`. The curve goes smoothly through every point, and turns sharply at one with
 * a star.
 */

interface Knot {
  x: number;
  y: number;
  sharp: boolean;
}

/** How far a curve keeps its direction before it turns to the next point, as a share of the way. */
const REACH = 0.36;

/** A closed shape through these points. */
export function shape(points: string): string {
  return path(knots(points), true);
}

/** An open line through these points. */
export function stroke(points: string): string {
  return path(knots(points), false);
}

/** Straight lines through these points, closed. */
export function plate(points: string): string {
  return `M${points.trim().split(/\s+/).join('L')}Z`;
}

/**
 * An arm, a leg or a sleeve: `'x,y,width x,y,width …'` along its middle, from the body outward.
 * The ends are round.
 */
export function limb(points: string): string {
  const joints = points
    .trim()
    .split(/\s+/)
    .map((point) => point.split(',').map(Number) as [x: number, y: number, width: number]);
  const left: Knot[] = [];
  const right: Knot[] = [];
  joints.forEach(([x, y, width], index) => {
    const [fromX, fromY] = joints[Math.max(0, index - 1)]!;
    const [toX, toY] = joints[Math.min(joints.length - 1, index + 1)]!;
    const length = Math.hypot(toX - fromX, toY - fromY) || 1;
    const [alongX, alongY] = [(toX - fromX) / length, (toY - fromY) / length];
    const half = width / 2;
    const end = index === 0 ? -1 : index === joints.length - 1 ? 1 : 0;
    // A round end: the corners are cut, and one more point sits past the last joint.
    const across = end === 0 ? half : half * 0.86;
    left.push({ x: x + alongY * across, y: y - alongX * across, sharp: false });
    right.push({ x: x - alongY * across, y: y + alongX * across, sharp: false });
    if (end !== 0) {
      const tip = {
        x: x + alongX * end * half * 0.62,
        y: y + alongY * end * half * 0.62,
        sharp: false,
      };
      if (end < 0) left.unshift(tip);
      else left.push(tip);
    }
  });
  return path([...left, ...right.reverse()], true);
}

/**
 * A fold or a highlight, as a brush makes it: pointed at both ends, and this wide in the middle.
 */
export function sliver(points: string, width: number): string {
  const middle = knots(points);
  const last = middle.length - 1;
  const sides: [Knot[], Knot[]] = [[], []];
  middle.forEach(({ x, y }, index) => {
    if (index === 0 || index === last) return;
    const [before, after] = [middle[index - 1]!, middle[index + 1]!];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    const half = (width / 2) * Math.sin((Math.PI * index) / last) ** 0.6;
    const [overX, overY] = [
      ((after.y - before.y) / length) * half,
      ((before.x - after.x) / length) * half,
    ];
    sides[0].push({ x: x + overX, y: y + overY, sharp: false });
    sides[1].unshift({ x: x - overX, y: y - overY, sharp: false });
  });
  const ends = [middle[0]!, middle[last]!].map((knot) => ({ ...knot, sharp: true }));
  return path([ends[0]!, ...sides[0], ends[1]!, ...sides[1]], true);
}

function knots(points: string): Knot[] {
  return points
    .trim()
    .split(/\s+/)
    .map((point) => {
      const sharp = point.endsWith('*');
      const [x, y] = (sharp ? point.slice(0, -1) : point).split(',').map(Number);
      if (x === undefined || y === undefined || Number.isNaN(x + y)) {
        throw new Error(`"${point}" isn't a point.`);
      }
      return { x, y, sharp };
    });
}

function path(points: Knot[], closed: boolean): string {
  const last = points.length - 1;
  const at = (index: number) => points[(index + points.length) % points.length]!;
  /** Which way the curve is going at a point: along the line between its two neighbors. */
  const heading = (index: number): [number, number] => {
    const point = at(index);
    if (point.sharp || (!closed && (index === 0 || index === last))) return [0, 0];
    const [before, after] = [at(index - 1), at(index + 1)];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    return [(after.x - before.x) / length, (after.y - before.y) / length];
  };
  let text = `M${round(points[0]!.x)},${round(points[0]!.y)}`;
  for (let index = 0; index < (closed ? points.length : last); index++) {
    const [from, to] = [at(index), at(index + 1)];
    const reach = Math.hypot(to.x - from.x, to.y - from.y) * REACH;
    const [outX, outY] = heading(index);
    const [inX, inY] = heading(closed ? (index + 1) % points.length : index + 1);
    text += `C${round(from.x + outX * reach)},${round(from.y + outY * reach)} `;
    text += `${round(to.x - inX * reach)},${round(to.y - inY * reach)} `;
    text += `${round(to.x)},${round(to.y)}`;
  }
  return closed ? `${text}Z` : text;
}

const round = (value: number) => Math.round(value * 10) / 10;
