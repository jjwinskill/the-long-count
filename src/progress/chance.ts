import { seededRandom, type RandomSource } from '../engine/shuffle.ts';

/** How many numbers each source has given so far. Plain data, to be saved with the table. */
export interface Drawn {
  cards: number;
  moments: number;
  chatter: number;
}

/** Everything at one table that's left to chance. */
export interface Chance {
  /** The order of the cards. */
  cards: RandomSource;
  /** The moments of the count checks, and what they ask. */
  moments: RandomSource;
  /** What the stranger who comes with a drink says. */
  chatter: RandomSource;
  readonly drawn: Drawn;
}

export const NOTHING_DRAWN: Drawn = { cards: 0, moments: 0, chatter: 0 };

/**
 * The chance at one table of a game. A game gets its seed when it begins, and from then on what
 * comes next is settled. So closing the page and opening it again can never bring another card or
 * another question, whenever that's done.
 *
 * `table` counts the tables of this game, and `drawn` is how far along the last visit was.
 */
export function chanceAt(seed: number, table: number, drawn: Drawn = NOTHING_DRAWN): Chance {
  const now: Drawn = { ...NOTHING_DRAWN };
  const source = (which: keyof Drawn, place: number): RandomSource => {
    const random = seededRandom(seed + SOURCES * table + place);
    const next = () => {
      now[which] += 1;
      return random();
    };
    for (let one = 0; one < drawn[which]; one++) next();
    return next;
  };
  return {
    cards: source('cards', 0),
    moments: source('moments', 1),
    chatter: source('chatter', 2),
    drawn: now,
  };
}

const SOURCES = 3;
