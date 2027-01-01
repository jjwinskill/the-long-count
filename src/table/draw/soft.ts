import { CARD_HEIGHT } from '../layout.ts';
import type { TableLook } from '../table-look.ts';
import { blank, glow } from './canvas.ts';

/** How much bigger a shadow's picture is than the thing that casts it. */
export const CARD_SHADOW = 1.5;
export const CHIP_SHADOW = 1.7;

/** The shadow of a card, soft at its edges. One picture is used for every card. */
export function drawCardShadow(blur: number): HTMLCanvasElement {
  const w = 120;
  const h = w * CARD_HEIGHT;
  const { picture, pen } = blank(w * CARD_SHADOW, h * CARD_SHADOW);
  // Only the shadow lands in the picture. What casts it is off to the side.
  const aside = picture.width * 2;
  pen.shadowColor = '#000';
  pen.shadowBlur = blur;
  pen.shadowOffsetX = aside;
  pen.beginPath();
  pen.roundRect((picture.width - w) / 2 - aside, (picture.height - h) / 2, w, h, w * 0.08);
  pen.fill();
  return picture;
}

export function drawChipShadow(): HTMLCanvasElement {
  const size = 96;
  const { picture, pen } = blank(size, size);
  pen.fillStyle = glow(pen, size / 2, size / 2, size / 2, [
    [0, 'rgba(0, 0, 0, 0.95)'],
    [0.55, 'rgba(0, 0, 0, 0.8)'],
    [0.78, 'rgba(0, 0, 0, 0.28)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  pen.fillRect(0, 0, size, size);
  return picture;
}

/** Light takes the color of the cloth it falls on. */
const POOLS: Readonly<Record<TableLook, readonly [string, string, string]>> = {
  casino: ['rgba(96, 150, 96, 0.8)', 'rgba(80, 130, 82, 0.42)', 'rgba(60, 100, 64, 0)'],
  motel: ['rgba(206, 120, 112, 0.7)', 'rgba(160, 76, 90, 0.38)', 'rgba(107, 37, 80, 0)'],
  kitchen: ['rgba(196, 128, 62, 0.8)', 'rgba(160, 92, 44, 0.42)', 'rgba(120, 60, 28, 0)'],
};

/** A pool of light, laid over the cloth behind the hand that has to decide. */
export function drawPool(look: TableLook): HTMLCanvasElement {
  const [middle, between, edge] = POOLS[look];
  const size = 160;
  const { picture, pen } = blank(size, size);
  pen.fillStyle = glow(pen, size / 2, size / 2, size / 2, [
    [0, middle],
    [0.5, between],
    [1, edge],
  ]);
  pen.fillRect(0, 0, size, size);
  return picture;
}
