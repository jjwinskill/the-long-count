import type { Cents } from '../../engine/money.ts';
import { apart, fade, fill, line, type Pen } from './canvas.ts';
import { font, LABELS } from './fonts.ts';

/** From this many on they come in a box, with the number on it. */
export const IN_A_BOX: Cents = 25_00;

/**
 * What's played for in the kitchen: single matchsticks, five of them with a rubber band around, and
 * boxes with more. Each fills the same canvas as the chip that's worth as much. Half a matchstick is
 * a matchstick that somebody broke.
 */
export function drawMatches(pen: Pen, amount: Cents, size: number): void {
  if (amount >= IN_A_BOX) drawBox(pen, amount / 100, size);
  else if (amount === 5_00) drawBundle(pen, size);
  else drawStick(pen, size, amount >= 1_00 ? 1 : 0.55);
}

const LONG = 0.94;

function drawStick(pen: Pen, size: number, part: number): void {
  const [length, thick] = [size * LONG * part, size * 0.085];
  apart(pen, () => {
    pen.translate(size / 2, size / 2);
    const from = -length / 2;
    fill(pen, 'rgba(0, 0, 0, 0.45)', () => pen.rect(from, thick * 0.1, length, thick));
    fill(pen, wood(pen, thick), () => pen.rect(from, -thick / 2, length, thick));
    if (part < 1) {
      // Where it was broken off.
      fill(pen, '#f8e6bd', () => {
        pen.moveTo(from, -thick / 2);
        pen.lineTo(from - thick * 0.9, -thick * 0.1);
        pen.lineTo(from - thick * 0.2, 0);
        pen.lineTo(from - thick * 0.6, thick / 2);
        pen.lineTo(from, thick / 2);
      });
    }
    drawHead(pen, from + length, 0, thick);
  });
}

function drawBundle(pen: Pen, size: number): void {
  const [length, thick] = [size * LONG, size * 0.1];
  apart(pen, () => {
    pen.translate(size / 2, size / 2);
    fill(pen, 'rgba(0, 0, 0, 0.4)', () => pen.rect(-length / 2, -thick * 2.2, length, thick * 5.4));
    for (const [stick, off] of [0.02, -0.03, 0.04, 0, -0.02].entries()) {
      const y = (stick - 2) * thick * 1.06;
      const from = -length / 2 + off * size;
      fill(pen, wood(pen, thick, y), () => pen.rect(from, y - thick / 2, length * 0.96, thick));
      line(pen, 'rgba(70, 36, 14, 0.7)', size * 0.008, () => {
        pen.moveTo(from, y + thick / 2);
        pen.lineTo(from + length * 0.96, y + thick / 2);
      });
      drawHead(pen, from + length * 0.96, y, thick);
    }
    fill(pen, '#7d2418', () =>
      pen.roundRect(-size * 0.09, -thick * 2.75, size * 0.09, thick * 5.5, size * 0.03),
    );
    fill(pen, 'rgba(255, 200, 160, 0.35)', () =>
      pen.rect(-size * 0.07, -thick * 2.6, size * 0.02, thick * 5.2),
    );
  });
}

function drawBox(pen: Pen, matches: number, size: number): void {
  const [w, h] = [size * 0.96, size * 0.66];
  const [x, y] = [(size - w) / 2, (size - h) / 2];
  const paper = matches >= 100 ? '#1f5f6b' : '#a63a29';
  fill(pen, '#231510', () => pen.roundRect(x, y + size * 0.1, w, h, size * 0.03));
  // The drawer sticks out a little, and the matches in it show.
  fill(pen, '#d9bd8b', () => pen.rect(x + w * 0.9, y + h * 0.06, w * 0.1, h * 0.88));
  for (let head = 0; head < 5; head++) {
    fill(pen, '#c0392b', () =>
      pen.arc(x + w * 0.95, y + h * (0.16 + head * 0.17), h * 0.07, 0, Math.PI * 2),
    );
  }
  const cover = fade(
    pen,
    [x, y],
    [x, y + h],
    [
      [0, 'rgba(255, 240, 210, 0.22)'],
      [0.4, 'rgba(255, 240, 210, 0)'],
      [1, 'rgba(0, 0, 0, 0.3)'],
    ],
  );
  for (const color of [paper, cover]) {
    fill(pen, color, () => pen.roundRect(x, y, w * 0.9, h, size * 0.02));
  }
  fill(pen, '#f7e6bd', () => pen.rect(x + w * 0.08, y + h * 0.13, w * 0.74, h * 0.74));
  pen.fillStyle = '#33120c';
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.font = font(LABELS, h * 0.72);
  pen.fillText(String(matches), x + w * 0.45, y + h * 0.53, w * 0.68);
}

function drawHead(pen: Pen, x: number, y: number, thick: number): void {
  fill(pen, '#c0392b', () => pen.ellipse(x, y, thick * 1.15, thick * 0.78, 0, 0, Math.PI * 2));
  fill(pen, 'rgba(255, 210, 180, 0.6)', () =>
    pen.ellipse(x - thick * 0.2, y - thick * 0.28, thick * 0.4, thick * 0.18, 0, 0, Math.PI * 2),
  );
}

function wood(pen: Pen, thick: number, y = 0): CanvasGradient {
  return fade(
    pen,
    [0, y - thick / 2],
    [0, y + thick / 2],
    [
      [0, '#fbe9c0'],
      [0.55, '#e8c98f'],
      [1, '#9c7443'],
    ],
  );
}
