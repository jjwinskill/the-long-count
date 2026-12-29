import type { RandomSource } from '../../engine/shuffle.ts';
import type { Point } from '../geometry.ts';
import { blank, type Pen } from './canvas.ts';

/** Shared by the rooms that a table can be in. */

/** The window, in the layout's own pixels. */
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

export function trace(pen: Pen, points: readonly Point[]): void {
  points.forEach(({ x, y }, index) => (index === 0 ? pen.moveTo(x, y) : pen.lineTo(x, y)));
}

export interface Weave {
  strokes: number;
  length: number;
  light: number;
  dark: number;
}

/** A small square of cloth fibers that repeats without a seam. */
export function tile(
  pen: Pen,
  random: RandomSource,
  dot: number,
  { strokes, length, light, dark }: Weave,
): CanvasPattern {
  const size = 420;
  const { picture, pen: cloth } = blank(size, size);
  cloth.lineCap = 'round';
  for (let index = 0; index < strokes; index++) {
    const [x, y] = [random() * size, random() * size];
    const angle = random() * Math.PI * 2;
    const reach = length * (0.5 + random());
    const bright = random() < 0.5;
    const alpha = random() * (bright ? light : dark);
    if (alpha < 0.004) continue;
    cloth.strokeStyle = bright ? `rgba(235, 255, 225, ${alpha})` : `rgba(0, 12, 4, ${alpha})`;
    cloth.lineWidth = 0.6 + random() * 0.6;
    cloth.beginPath();
    // Drawn again on the other side wherever it crosses an edge.
    for (const across of x < 8 ? [0, size] : x > size - 8 ? [0, -size] : [0]) {
      for (const down of y < 8 ? [0, size] : y > size - 8 ? [0, -size] : [0]) {
        cloth.moveTo(x + across, y + down);
        cloth.lineTo(x + across + Math.cos(angle) * reach, y + down + Math.sin(angle) * reach);
      }
    }
    cloth.stroke();
  }
  const pattern = pen.createPattern(picture, 'repeat');
  if (!pattern) throw new Error('This browser cannot repeat a picture.');
  // One dot of the pattern is one dot of the screen, so that it stays fine on every screen.
  pattern.setTransform(new DOMMatrix().scale(dot));
  return pattern;
}
