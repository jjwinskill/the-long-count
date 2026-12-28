import type { Card } from './card.ts';

/** Gives a number from 0 up to, but not including, 1. */
export type RandomSource = () => number;

/**
 * The same cards in a new order, each order as likely as any other. The chance comes from outside:
 * the game passes a real random source, and tests and the simulator pass `seededRandom`.
 */
export function shuffle(cards: readonly Card[], random: RandomSource): Card[] {
  const shuffled = cards.slice();
  for (let last = shuffled.length - 1; last > 0; last--) {
    const pick = Math.floor(random() * (last + 1));
    const card = shuffled[last]!;
    shuffled[last] = shuffled[pick]!;
    shuffled[pick] = card;
  }
  return shuffled;
}

/**
 * Numbers that look random but are the same every time for the same seed (Chris Doty-Humphrey's
 * sfc32). Changing how it works changes the result of every simulation that has been written down.
 */
export function seededRandom(seed: number): RandomSource {
  let a = 0;
  let b = seed | 0;
  let c = 0;
  let counter = 1;
  const next = () => {
    const sum = (a + b + counter) | 0;
    counter = (counter + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (((c << 21) | (c >>> 11)) + sum) | 0;
    return (sum >>> 0) / 0x1_0000_0000;
  };
  // Neighboring seeds start out alike. This many steps mixes them.
  for (let step = 0; step < 15; step++) next();
  return next;
}
