import type { Tone } from '../scene.ts';
import { apart, blank, fill, line } from './canvas.ts';
import { font, LABELS } from './fonts.ts';

interface Style {
  paper: string | null;
  edge: string | null;
  ink: string;
}

const STYLES: Readonly<Record<Tone, Style>> = {
  total: { paper: 'rgba(10, 14, 11, 0.78)', edge: 'rgba(232, 205, 140, 0.38)', ink: '#f6ecd3' },
  // The hand that has to decide is dark on light, where all the others are light on dark.
  turn: { paper: '#f2d48a', edge: '#fff3cf', ink: '#231703' },
  won: { paper: '#1f6f45', edge: '#bfe8cb', ink: '#ffffff' },
  lost: { paper: '#5c1519', edge: 'rgba(240, 170, 160, 0.6)', ink: '#ffe9e2' },
  even: { paper: '#4b4a45', edge: 'rgba(230, 226, 214, 0.6)', ink: '#ffffff' },
  money: { paper: null, edge: null, ink: '#fbeec6' },
  notice: { paper: 'rgba(10, 14, 11, 0.82)', edge: 'rgba(232, 205, 140, 0.5)', ink: '#f6ecd3' },
};

/** Room around a label for its shadow, in the layout's pixels. */
export const LABEL_MARGIN = 4;

/** A few words on a small plate, or straight on the felt. They shrink if they have to, to fit. */
export function drawLabel(
  text: string,
  tone: Tone,
  { w, h }: { w: number; h: number },
  sharpness: number,
): HTMLCanvasElement {
  const { paper, edge, ink } = STYLES[tone];
  const { picture, pen } = blank(
    (w + LABEL_MARGIN * 2) * sharpness,
    (h + LABEL_MARGIN * 2) * sharpness,
  );
  pen.scale(sharpness, sharpness);
  pen.translate(LABEL_MARGIN + w / 2, LABEL_MARGIN + h / 2);
  pen.textAlign = 'center';
  pen.textBaseline = 'alphabetic';
  const pad = paper ? h * 0.32 : 0;
  const { size, width } = fitText(text, w - pad * 2, h);
  pen.font = font(LABELS, size);
  if (paper) {
    const plate = Math.min(w, Math.max(h * 1.55, width + pad * 2.2));
    const outline = () => pen.roundRect(-plate / 2, -h / 2, plate, h, h * 0.3);
    apart(pen, () => {
      pen.shadowColor = 'rgba(0, 0, 0, 0.6)';
      pen.shadowBlur = 2.5 * sharpness;
      pen.shadowOffsetY = 0.8 * sharpness;
      fill(pen, paper, outline);
    });
    if (edge) line(pen, edge, Math.max(0.6, h * 0.045), outline);
  } else {
    pen.shadowColor = 'rgba(0, 0, 0, 0.9)';
    pen.shadowBlur = 2.5 * sharpness;
    pen.shadowOffsetY = 0.6 * sharpness;
  }
  pen.fillStyle = ink;
  pen.fillText(text, 0, size * 0.355);
  if (!paper) pen.fillText(text, 0, size * 0.355);
  return picture;
}

let ruler: CanvasRenderingContext2D | null = null;

/** The biggest letters that fit, and how wide the text then is. */
export function fitText(text: string, w: number, h: number): { size: number; width: number } {
  ruler ??= blank(1, 1).pen;
  const size = h * 0.86;
  ruler.font = font(LABELS, size);
  const { width } = ruler.measureText(text);
  const squeeze = Math.min(1, w / width);
  return { size: size * squeeze, width: width * squeeze };
}
