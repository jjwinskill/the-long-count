/** Small helpers for drawing in code. Everything on the table is drawn with these. */

export type Pen = CanvasRenderingContext2D;

/** A blank picture of whole pixels, and something to draw on it with. */
export function blank(width: number, height: number): { picture: HTMLCanvasElement; pen: Pen } {
  const picture = document.createElement('canvas');
  picture.width = Math.max(1, Math.ceil(width));
  picture.height = Math.max(1, Math.ceil(height));
  const pen = picture.getContext('2d');
  if (!pen) throw new Error('This browser cannot draw on a canvas.');
  return { picture, pen };
}

/** Draws, then puts the pen back as it was. */
export function apart(pen: Pen, draw: () => void): void {
  pen.save();
  draw();
  pen.restore();
}

export function fill(pen: Pen, color: string | CanvasGradient | CanvasPattern, path: () => void) {
  pen.beginPath();
  path();
  pen.fillStyle = color;
  pen.fill();
}

export function line(pen: Pen, color: string | CanvasGradient, width: number, path: () => void) {
  pen.beginPath();
  path();
  pen.strokeStyle = color;
  pen.lineWidth = width;
  pen.stroke();
}

type Stops = readonly (readonly [at: number, color: string])[];

export function fade(pen: Pen, from: [number, number], to: [number, number], stops: Stops) {
  const gradient = pen.createLinearGradient(...from, ...to);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}

export function glow(pen: Pen, x: number, y: number, radius: number, stops: Stops) {
  const gradient = pen.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, color] of stops) gradient.addColorStop(at, color);
  return gradient;
}
