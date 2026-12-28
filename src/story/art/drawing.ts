/**
 * How a person is drawn: a stack of flat shapes. In figure units a person six feet tall is 1,000
 * high. The floor is at 0 and up is negative. Everybody faces right, and is turned around to face
 * left.
 */

/** What a shape is painted with. The place decides the colors. */
export type Paint = 'ink' | 'rim' | 'paper' | 'shade' | 'accent' | 'glass';

export interface Part {
  d: string;
  /** Black if left out, with a rim of light along the side the light comes from. */
  paint?: Paint;
  /** A line this wide, instead of a filled shape. */
  line?: number;
  /** Moved, turned or scaled, as in SVG. */
  at?: string;
  /** No rim of light, for a small black shape on top of another. */
  flat?: boolean;
  /** Smolders or curls, when things may move. */
  life?: 'ember' | 'smoke';
}

export interface Drawing {
  parts: readonly Part[];
  /** The middle of the face, for close-ups. */
  face: readonly [x: number, y: number];
}

/** The same parts, moved, turned or scaled together. */
export function placed(at: string, parts: readonly Part[]): Part[] {
  return parts.map((part) => ({ ...part, at: part.at ? `${at} ${part.at}` : at }));
}

export const paint = (paint: Paint, d: string, more: Partial<Part> = {}): Part => ({
  d,
  paint,
  ...more,
});
export const ink = (d: string, more: Partial<Part> = {}): Part => ({ d, ...more });

/** The colors a place lends to the people in it. */
export interface Light {
  ink: string;
  /** The rim along everybody's edge. */
  rim: string;
  /** Shirts, cards and cuffs. */
  paper: string;
  /** Between black and white: a hatband, a mug. */
  shade: string;
  /** The one color. */
  accent: string;
  /** Which way the light comes from: -1 is left, 1 is right. */
  from: -1 | 1;
}

/** Somewhere between two colors, both written as `#rrggbb`. 0 is all the first one. */
export function mix(one: string, other: string, share: number): string {
  const channel = (color: string, at: number) => parseInt(color.slice(at, at + 2), 16);
  return `#${[1, 3, 5]
    .map((at) => channel(one, at) * (1 - share) + channel(other, at) * share)
    .map((value) => Math.round(value).toString(16).padStart(2, '0'))
    .join('')}`;
}
