import type { Rules } from '../engine/rules.ts';

/** A hard total that's hit by the chart, but stands once the true count is high enough. */
export interface CountPlay {
  readonly total: number;
  /** What the dealer's card is worth. */
  readonly against: number;
  /** Stand when the true count is this or higher. */
  readonly from: number;
}

/**
 * The count-based plays, besides insurance. They're for a hard total of any number of cards, and
 * the same at every number of decks. Decision 57 chose them, from the published list in section 5
 * of docs/research/counting-math.md.
 */
export const COUNT_PLAYS: readonly CountPlay[] = [
  { total: 16, against: 10, from: 0 },
  { total: 15, against: 10, from: 4 },
  { total: 12, against: 3, from: 2 },
  { total: 12, against: 2, from: 3 },
];

/** All the true counts that something changes at. */
export interface CountNumbers {
  readonly plays: readonly CountPlay[];
  /** Take insurance when the true count is this or higher, whatever the player is holding. */
  readonly insureFrom: number;
}

export const TAUGHT_NUMBERS: CountNumbers = { plays: COUNT_PLAYS, insureFrom: 3 };

/**
 * At some tables the best numbers are different enough to matter. Every play was weighed at every
 * count and with every number of decks, by the game's own reading of the shoe: section "The
 * count-based plays, weighed again" of docs/research/simulation-results.md. The published numbers
 * are in section 5 of docs/research/counting-math.md. No level has one of these tables together
 * with these plays, so they only come up in Free Play.
 */
const ONE_DECK: CountNumbers = {
  plays: [
    // At 0 it depends on the cards: two of them hit, and three or more stand.
    { total: 16, against: 10, from: 1 },
    { total: 15, against: 10, from: 4 },
    { total: 12, against: 3, from: 3 },
    { total: 12, against: 2, from: 5 },
  ],
  insureFrom: 2,
};

/** The best numbers for exactly these rules. */
export function exactNumbers({ decks, dealerHitsSoft17 }: Rules): CountNumbers {
  if (decks === 1) return ONE_DECK;
  return decks === 2 ? twoDecks(dealerHitsSoft17 ? 4 : 5) : TAUGHT_NUMBERS;
}

/** As taught, but for standing on 12 against a 2, which has to wait for this. */
function twoDecks(from: number): CountNumbers {
  const plays = COUNT_PLAYS.map((play) =>
    play.total === 12 && play.against === 2 ? { ...play, from } : play,
  );
  return { ...TAUGHT_NUMBERS, plays };
}

/** The count-based play for a hard total, whatever the count is right now. */
export function countPlayFor(
  total: number,
  against: number,
  { plays }: CountNumbers = TAUGHT_NUMBERS,
): CountPlay | undefined {
  return plays.find((play) => play.total === total && play.against === against);
}
