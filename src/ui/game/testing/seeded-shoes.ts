import { seededRandom, shuffle } from '../../../engine/shuffle.ts';
import type { SittingOptions } from '../sitting.ts';

/** One shoe after another, always the same ones for the same seed. */
export function seededShoes(seed: number): SittingOptions['shuffle'] {
  const random = seededRandom(1_000 + seed);
  return (cards) => shuffle(cards, random);
}
