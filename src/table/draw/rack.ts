import { seededRandom } from '../../engine/shuffle.ts';
import type { Layout } from '../layout.ts';
import { apart, fade, fill, line, type Pen } from './canvas.ts';

const TUBES = [
  '#d8962c',
  '#26242a',
  '#26242a',
  '#1f7a4b',
  '#1f7a4b',
  '#b3202a',
  '#b3202a',
  '#e9e3d3',
];
const SPOTS = [
  '#5b2410',
  '#e6dcc4',
  '#e6dcc4',
  '#f3ead6',
  '#f3ead6',
  '#f3ead6',
  '#f3ead6',
  '#4a5d86',
];

/** The dealer's own chips, on edge in their tubes, sunk into the table at the dealer's side. */
export function drawRack(pen: Pen, { rack }: Layout): void {
  const { x, y, w, h } = rack;
  const rim = w * 0.018;
  apart(pen, () => {
    pen.shadowColor = 'rgba(0, 0, 0, 0.7)';
    pen.shadowBlur = h * 0.5 * pen.getTransform().a;
    fill(pen, '#1a120c', () =>
      pen.roundRect(x - rim, y - rim, w + rim * 2, h + rim * 2, rim * 1.4),
    );
  });
  const brass = fade(
    pen,
    [x, 0],
    [x + w, 0],
    [
      [0, '#6d5220'],
      [0.5, '#e2c073'],
      [1, '#6d5220'],
    ],
  );
  line(pen, brass, rim * 0.5, () =>
    pen.roundRect(x - rim * 0.7, y - rim * 0.7, w + rim * 1.4, h + rim * 1.4, rim * 1.2),
  );
  const tube = w / TUBES.length;
  const chip = tube * 0.085;
  const random = seededRandom(25);
  TUBES.forEach((color, index) => {
    const left = x + index * tube + tube * 0.06;
    const wide = tube * 0.88;
    apart(pen, () => {
      pen.beginPath();
      pen.roundRect(left, y, wide, h, tube * 0.05);
      pen.clip();
      pen.fillStyle = color;
      pen.fillRect(left, y, wide, h);
      for (let at = 0; at * chip < h; at++) {
        const top = y + at * chip;
        pen.fillStyle = SPOTS[index]!;
        // Nobody lines the spots up, so they wander from chip to chip.
        const off = random();
        for (const spot of [0, 0.36, 0.72]) {
          const from = ((spot + off) % 1.08) - 0.08;
          pen.fillRect(left + from * wide, top, wide * 0.12, chip);
        }
        pen.fillStyle = 'rgba(0, 0, 0, 0.5)';
        pen.fillRect(left, top + chip * 0.84, wide, chip * 0.16);
      }
      pen.fillStyle = fade(
        pen,
        [left, 0],
        [left + wide, 0],
        [
          [0, 'rgba(0, 0, 0, 0.82)'],
          [0.3, 'rgba(0, 0, 0, 0.12)'],
          [0.45, 'rgba(255, 240, 210, 0.2)'],
          [0.65, 'rgba(0, 0, 0, 0.18)'],
          [1, 'rgba(0, 0, 0, 0.85)'],
        ],
      );
      pen.fillRect(left, y, wide, h);
      pen.fillStyle = fade(
        pen,
        [0, y],
        [0, y + h],
        [
          [0, 'rgba(0, 0, 0, 0.45)'],
          [0.75, 'rgba(0, 0, 0, 0)'],
          [1, 'rgba(0, 0, 0, 0.55)'],
        ],
      );
      pen.fillRect(left, y, wide, h);
    });
  });
}
