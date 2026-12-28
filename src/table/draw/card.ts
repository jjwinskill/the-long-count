import type { Card, Rank, Suit } from '../../engine/card.ts';
import { CARD_HEIGHT, RANK_CORNER } from '../layout.ts';
import { apart, fade, fill, glow, line, type Pen } from './canvas.ts';
import { drawCourt } from './court.ts';
import { font, PRINT } from './fonts.ts';
import { drawSuit, INK } from './suits.ts';

const CORNER = 0.075;

/** The paper every card is printed on, a card wide and with rounded corners. */
function drawPaper(pen: Pen, w: number): void {
  const h = w * CARD_HEIGHT;
  const edge = Math.max(0.5, w * 0.008);
  const outline = (inset: number) =>
    pen.roundRect(inset, inset, w - inset * 2, h - inset * 2, w * CORNER - inset);
  fill(pen, '#b9ae95', () => outline(0));
  const paper = fade(
    pen,
    [0, 0],
    [w, h],
    [
      [0, '#fffdf6'],
      [0.6, '#f8f3e6'],
      [1, '#ece4d1'],
    ],
  );
  fill(pen, paper, () => outline(edge));
}

/** The face of a card, from the top left corner of the canvas. The rank is big, as in a casino. */
export function drawFace(pen: Pen, { rank, suit }: Card, w: number): void {
  const h = w * CARD_HEIGHT;
  drawPaper(pen, w);
  if (rank === 'J' || rank === 'Q' || rank === 'K') drawCourt(pen, rank, suit, w);
  else drawPips(pen, rank, suit, w);
  drawIndex(pen, rank, suit, w);
  apart(pen, () => {
    pen.translate(w, h);
    pen.rotate(Math.PI);
    drawIndex(pen, rank, suit, w);
  });
}

/** The rank and suit in the corner. The rank fills the part of the card that's never covered. */
function drawIndex(pen: Pen, rank: Rank, suit: Suit, w: number): void {
  const { x, y, w: wide, h: high } = RANK_CORNER;
  apart(pen, () => {
    pen.fillStyle = INK[suit];
    pen.textAlign = 'center';
    pen.textBaseline = 'alphabetic';
    // Besley's capitals are 0.7 of its size, and this makes them as tall as the corner allows.
    const size = ((high - 0.03) / 0.71) * w * (rank === 'Q' ? 0.93 : 1);
    pen.font = font(PRINT, size);
    const width = pen.measureText(rank).width;
    const squeeze = Math.min(1, ((wide - 0.03) * w) / width);
    pen.translate((x + wide / 2) * w, (y + high - 0.01) * w);
    pen.scale(squeeze, 1);
    if (rank === '10') pen.letterSpacing = `${-size * 0.04}px`;
    pen.fillText(rank, 0, 0);
  });
  drawSuit(pen, suit, (x + wide / 2) * w, (y + high + 0.145) * w, w * 0.21);
}

/**
 * The two big corners leave a block free at the top right and one at the bottom left, so the pips
 * are split between those, with an odd one in the middle. In card widths, from the block's middle.
 */
const IN_BLOCK: Readonly<Record<number, readonly (readonly [number, number])[]>> = {
  1: [[0, -0.12]],
  2: [
    [-0.12, -0.12],
    [0.12, -0.12],
  ],
  3: [
    [-0.12, -0.18],
    [0.12, -0.18],
    [0, 0.06],
  ],
  4: [
    [-0.12, -0.18],
    [0.12, -0.18],
    [-0.12, 0.08],
    [0.12, 0.08],
  ],
  5: [
    [-0.13, -0.2],
    [0.13, -0.2],
    [0, -0.04],
    [-0.13, 0.12],
    [0.13, 0.12],
  ],
};

function drawPips(pen: Pen, rank: Rank, suit: Suit, w: number): void {
  const h = w * CARD_HEIGHT;
  if (rank === 'A') {
    drawSuit(pen, suit, w / 2, h / 2, w * 0.34);
    return;
  }
  const count = Number(rank);
  const size = w * 0.185;
  if (count % 2 === 1) drawSuit(pen, suit, w / 2, h / 2, size);
  for (const half of [0, 1]) {
    apart(pen, () => {
      if (half) {
        pen.translate(w, h);
        pen.rotate(Math.PI);
      }
      for (const [across, down] of IN_BLOCK[Math.floor(count / 2)]!) {
        drawSuit(pen, suit, (0.705 + across) * w, (0.38 + down) * w, size);
      }
    });
  }
}

/** The back: a white border around a lattice, in one color, the same from both ends. */
export function drawBack(pen: Pen, w: number): void {
  const h = w * CARD_HEIGHT;
  drawPaper(pen, w);
  const inset = w * 0.07;
  const panel = () => pen.roundRect(inset, inset, w - inset * 2, h - inset * 2, w * CORNER * 0.45);
  fill(pen, '#7d1720', panel);
  apart(pen, () => {
    pen.beginPath();
    panel();
    pen.clip();
    // Two sets of slanting lines cross to make diamonds, each with a dot in the middle.
    const step = w * 0.105;
    for (const slant of [1, -1]) {
      for (let x = -h; x < w + h; x += step) {
        line(pen, 'rgba(255, 238, 214, 0.62)', w * 0.014, () => {
          pen.moveTo(x, 0);
          pen.lineTo(x + slant * h * 0.62, h);
        });
      }
    }
    const middle = glow(pen, w / 2, h / 2, h * 0.62, [
      [0, 'rgba(255, 190, 150, 0.16)'],
      [1, 'rgba(40, 0, 6, 0.3)'],
    ]);
    pen.fillStyle = middle;
    pen.fillRect(0, 0, w, h);
    drawMedallion(pen, w, h);
  });
  line(pen, 'rgba(255, 238, 214, 0.9)', w * 0.012, () =>
    pen.roundRect(
      inset + w * 0.025,
      inset + w * 0.025,
      w - (inset + w * 0.025) * 2,
      h - (inset + w * 0.025) * 2,
      w * CORNER * 0.3,
    ),
  );
}

function drawMedallion(pen: Pen, w: number, h: number): void {
  apart(pen, () => {
    pen.translate(w / 2, h / 2);
    fill(pen, '#7d1720', () => pen.ellipse(0, 0, w * 0.225, w * 0.225, 0, 0, Math.PI * 2));
    line(pen, 'rgba(255, 238, 214, 0.9)', w * 0.014, () =>
      pen.arc(0, 0, w * 0.205, 0, Math.PI * 2),
    );
    for (let petal = 0; petal < 8; petal++) {
      pen.rotate(Math.PI / 4);
      fill(pen, 'rgba(255, 238, 214, 0.88)', () => {
        pen.moveTo(0, 0);
        pen.quadraticCurveTo(w * 0.05, -w * 0.09, 0, -w * 0.17);
        pen.quadraticCurveTo(-w * 0.05, -w * 0.09, 0, 0);
      });
    }
    fill(pen, '#7d1720', () => pen.arc(0, 0, w * 0.035, 0, Math.PI * 2));
  });
}
