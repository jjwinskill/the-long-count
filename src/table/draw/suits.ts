import type { Suit } from '../../engine/card.ts';
import { fill, type Pen } from './canvas.ts';

export const INK: Readonly<Record<Suit, string>> = {
  '♠': '#17161a',
  '♣': '#17161a',
  '♥': '#b3141d',
  '♦': '#b3141d',
};

/** Draws a suit in the middle of a square this wide. */
export function drawSuit(
  pen: Pen,
  suit: Suit,
  x: number,
  y: number,
  size: number,
  color = INK[suit],
) {
  pen.save();
  pen.translate(x, y);
  pen.scale(size, size);
  fill(pen, color, () => SHAPES[suit](pen));
  pen.restore();
}

/** Each shape is drawn in a square from -0.5 to 0.5. */
const SHAPES: Readonly<Record<Suit, (pen: Pen) => void>> = {
  '♥': (pen) => {
    pen.moveTo(0, 0.5);
    pen.bezierCurveTo(-0.12, 0.26, -0.48, 0.08, -0.48, -0.2);
    pen.bezierCurveTo(-0.48, -0.4, -0.35, -0.48, -0.24, -0.48);
    pen.bezierCurveTo(-0.11, -0.48, -0.03, -0.38, 0, -0.26);
    pen.bezierCurveTo(0.03, -0.38, 0.11, -0.48, 0.24, -0.48);
    pen.bezierCurveTo(0.35, -0.48, 0.48, -0.4, 0.48, -0.2);
    pen.bezierCurveTo(0.48, 0.08, 0.12, 0.26, 0, 0.5);
  },
  '♦': (pen) => {
    pen.moveTo(0, -0.52);
    pen.quadraticCurveTo(0.14, -0.22, 0.4, 0);
    pen.quadraticCurveTo(0.14, 0.22, 0, 0.52);
    pen.quadraticCurveTo(-0.14, 0.22, -0.4, 0);
    pen.quadraticCurveTo(-0.14, -0.22, 0, -0.52);
  },
  '♠': (pen) => {
    pen.moveTo(0, -0.5);
    pen.bezierCurveTo(0.1, -0.28, 0.47, -0.1, 0.47, 0.14);
    pen.bezierCurveTo(0.47, 0.31, 0.34, 0.37, 0.24, 0.37);
    pen.bezierCurveTo(0.15, 0.37, 0.08, 0.32, 0.045, 0.24);
    pen.bezierCurveTo(0.05, 0.38, 0.1, 0.46, 0.19, 0.5);
    pen.lineTo(-0.19, 0.5);
    pen.bezierCurveTo(-0.1, 0.46, -0.05, 0.38, -0.045, 0.24);
    pen.bezierCurveTo(-0.08, 0.32, -0.15, 0.37, -0.24, 0.37);
    pen.bezierCurveTo(-0.34, 0.37, -0.47, 0.31, -0.47, 0.14);
    pen.bezierCurveTo(-0.47, -0.1, -0.1, -0.28, 0, -0.5);
  },
  '♣': (pen) => {
    const leaf = (x: number, y: number) => {
      pen.moveTo(x + 0.225, y);
      pen.arc(x, y, 0.225, 0, Math.PI * 2);
    };
    leaf(0, -0.27);
    leaf(-0.25, 0.09);
    leaf(0.25, 0.09);
    pen.moveTo(-0.09, -0.12);
    pen.lineTo(0.09, -0.12);
    pen.bezierCurveTo(0.04, 0.1, 0.05, 0.4, 0.19, 0.5);
    pen.lineTo(-0.19, 0.5);
    pen.bezierCurveTo(-0.05, 0.4, -0.04, 0.1, -0.09, -0.12);
  },
};
