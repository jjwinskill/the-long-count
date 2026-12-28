import { signed } from '../words.ts';
import { blank, fill, line } from './canvas.ts';
import { font, LABELS } from './fonts.ts';

/** Blue and orange can be told apart by nearly everyone, and the number says it too. */
const PAPER = { '1': '#14507f', '0': '#4d4a43', '-1': '#9c4208' } as const;

/** What a card counts, on a small plate. */
export function drawTag(value: -1 | 0 | 1, w: number, h: number): HTMLCanvasElement {
  const { picture, pen } = blank(w, h);
  const edge = Math.max(1, h * 0.07);
  const outline = () => pen.roundRect(edge / 2, edge / 2, w - edge, h - edge, h * 0.28);
  fill(pen, PAPER[`${value}`], outline);
  line(pen, 'rgba(255, 255, 255, 0.75)', edge, outline);
  pen.fillStyle = '#ffffff';
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  pen.font = font(LABELS, h * 1.02);
  pen.fillText(signed(value), w / 2, h * 0.86);
  return picture;
}
