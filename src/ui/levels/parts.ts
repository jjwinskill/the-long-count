import type { ComponentType } from 'react';

/**
 * What the player sees around the levels, besides the table and the report card. A part is a scene,
 * by the name of its file in `src/story/scenes/`, or a screen, such as a rule card or a lesson. They
 * come one after another, and the game keeps which one the player has got to, and where in it.
 */
export type Part = { scene: string } | { screen: ComponentType<PartProps> };

export interface PartProps {
  /** What it was last told to keep, or null at its beginning. */
  bookmark: unknown;
  /** Keeps how far the player is, so that they can close the page and carry on from there. */
  onMove: (bookmark: unknown) => void;
  onDone: () => void;
  /** How often the level has been tried before. A lesson can be skipped the second time. */
  triesBefore: number;
  reduceMotion: boolean | null;
}

/**
 * By level: what comes before it, and what comes after it's been passed, along with the montage.
 * Without anything here, there's only a plain page with what the level takes. The sessions that build
 * the levels fill this in.
 */
export const PARTS: Readonly<
  Record<number, { before?: readonly Part[]; after?: readonly Part[] }>
> = {};
