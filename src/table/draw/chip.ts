import { dollars } from '../../engine/money.ts';
import type { Chip } from '../chips.ts';
import { apart, fade, fill, glow, line, type Pen } from './canvas.ts';
import { font, LABELS } from './fonts.ts';

interface Style {
  body: string;
  edge: string;
  spots: string;
  text: string;
  ink: string;
}

/** The usual American colors up to $1,000, and richer ones past that. */
const STYLES: ReadonlyMap<number, Style> = new Map([
  [dollars(1), style('#e9e3d3', '#4a5d86', '1', '#2b3554')],
  [dollars(5), style('#b3202a', '#f3ead6', '5')],
  [dollars(25), style('#1f7a4b', '#f3ead6', '25')],
  [dollars(100), style('#26242a', '#e6dcc4', '100')],
  [dollars(500), style('#6b3a8e', '#f0dca2', '500')],
  [dollars(1_000), style('#d8962c', '#5b2410', '1000', '#3a1606')],
  [dollars(5_000), style('#8a4a2b', '#8fc7d8', '5000')],
  [dollars(25_000), style('#1f6f86', '#f2c14e', '25000')],
  [dollars(100_000), style('#e4c56a', '#7d1720', '100000', '#4a0d12')],
]);

function style(body: string, spots: string, text: string, ink = '#fff6e0'): Style {
  return { body, spots, text, ink, edge: body };
}

/** How thick a chip is, beside how wide. */
export const CHIP_THICKNESS = 0.13;

const SPOTS = 6;

/**
 * A chip lying on the table, seen from a little in front: its top, and its edge below that. It
 * fills a canvas that's `size` wide and a chip's thickness taller.
 */
export function drawChip(pen: Pen, chip: Chip, size: number): void {
  const look = STYLES.get(chip);
  const thick = size * CHIP_THICKNESS;
  const radius = size / 2 - 0.5;
  const [x, y] = [size / 2, size / 2];
  if (!look) {
    drawCoin(pen, chip, size);
    return;
  }

  // The edge, with the same spots as the top running down it.
  const side = () => {
    pen.arc(x, y, radius, Math.PI, 0, true);
    pen.lineTo(x + radius, y + thick);
    pen.arc(x, y + thick, radius, 0, Math.PI);
    pen.closePath();
  };
  fill(pen, look.edge, side);
  apart(pen, () => {
    pen.beginPath();
    side();
    pen.clip();
    for (let spot = 0; spot < SPOTS; spot++) {
      const from = spotAngle(spot);
      const [a, b] = [x + Math.cos(from) * radius, x + Math.cos(from + SPOT) * radius];
      if (Math.sin(from + SPOT / 2) < 0) continue;
      pen.fillStyle = look.spots;
      pen.fillRect(Math.min(a, b), y, Math.abs(b - a), size);
    }
    pen.fillStyle = fade(
      pen,
      [0, 0],
      [size, 0],
      [
        [0, 'rgba(0, 0, 0, 0.75)'],
        [0.35, 'rgba(0, 0, 0, 0.28)'],
        [0.6, 'rgba(0, 0, 0, 0.32)'],
        [1, 'rgba(0, 0, 0, 0.78)'],
      ],
    );
    pen.fillRect(0, y, size, size);
  });

  // The top: clay, with the spots pressed in around it.
  fill(pen, look.body, () => pen.arc(x, y, radius, 0, Math.PI * 2));
  for (let spot = 0; spot < SPOTS; spot++) {
    const from = spotAngle(spot);
    fill(pen, look.spots, () => {
      pen.arc(x, y, radius, from, from + SPOT);
      pen.arc(x, y, radius * 0.76, from + SPOT, from, true);
      pen.closePath();
    });
  }
  line(pen, 'rgba(0, 0, 0, 0.35)', size * 0.018, () =>
    pen.arc(x, y, radius * 0.75, 0, Math.PI * 2),
  );
  // The paper in the middle says what it's worth.
  fill(pen, look.body, () => pen.arc(x, y, radius * 0.6, 0, Math.PI * 2));
  line(pen, look.spots, size * 0.022, () => pen.arc(x, y, radius * 0.6, 0, Math.PI * 2));
  line(pen, 'rgba(255, 255, 255, 0.22)', size * 0.014, () =>
    pen.arc(x, y - size * 0.012, radius * 0.6, Math.PI, 0),
  );
  apart(pen, () => {
    pen.fillStyle = look.ink;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    const tall = size * [0, 0.5, 0.44, 0.35, 0.28, 0.23, 0.19][look.text.length]!;
    pen.font = font(LABELS, tall);
    pen.fillText(look.text, x, y + tall * 0.04);
  });
  // Lit from above and behind the dealer.
  fill(
    pen,
    glow(pen, x - size * 0.12, y - size * 0.22, size * 0.75, [
      [0, 'rgba(255, 246, 220, 0.26)'],
      [0.5, 'rgba(255, 246, 220, 0.03)'],
      [1, 'rgba(0, 0, 0, 0.36)'],
    ]),
    () => pen.arc(x, y, radius, 0, Math.PI * 2),
  );
  line(pen, 'rgba(255, 250, 235, 0.35)', size * 0.02, () =>
    pen.arc(x, y, radius - size * 0.012, Math.PI * 1.08, Math.PI * 1.92),
  );
  line(pen, 'rgba(0, 0, 0, 0.4)', size * 0.018, () => pen.arc(x, y, radius, 0.05, Math.PI - 0.05));
}

const SPOT = 0.42;

function spotAngle(spot: number): number {
  return (spot / SPOTS) * Math.PI * 2 - SPOT / 2 + Math.PI / 6;
}

/** Silver, for the part of a payout that's less than a dollar. */
function drawCoin(pen: Pen, cents: number, size: number): void {
  const radius = size * 0.36;
  const [x, y] = [size / 2, size / 2];
  fill(pen, '#5d5f63', () => pen.arc(x, y + size * 0.045, radius, 0, Math.PI * 2));
  const silver = fade(
    pen,
    [x - radius, y - radius],
    [x + radius, y + radius],
    [
      [0, '#f4f4f1'],
      [0.5, '#b9bbbd'],
      [1, '#7e8186'],
    ],
  );
  fill(pen, silver, () => pen.arc(x, y, radius, 0, Math.PI * 2));
  line(pen, 'rgba(60, 62, 68, 0.65)', size * 0.02, () =>
    pen.arc(x, y, radius * 0.86, 0, Math.PI * 2),
  );
  apart(pen, () => {
    pen.fillStyle = 'rgba(34, 36, 42, 0.92)';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = font(LABELS, size * 0.36);
    pen.fillText(`${cents}¢`, x, y + size * 0.02);
  });
}
