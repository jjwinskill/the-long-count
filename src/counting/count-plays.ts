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
 * With one deck, three of them are different enough to matter. Every play was weighed at every count
 * and with every number of decks, by the game's own reading of the shoe: section "The count-based
 * plays, weighed again" of docs/research/simulation-results.md. The published numbers for one deck
 * are all around these, in section 5 of docs/research/counting-math.md. No level has both one deck and these plays,
 * so it only comes up in Free Play.
 */
const ONE_DECK: CountNumbers = {
  plays: [
    { total: 16, against: 10, from: 0 },
    { total: 15, against: 10, from: 4 },
    { total: 12, against: 3, from: 3 },
    { total: 12, against: 2, from: 5 },
  ],
  insureFrom: 2,
};

/** The best numbers for exactly this many decks. */
export function exactNumbers({ decks }: Rules): CountNumbers {
  return decks === 1 ? ONE_DECK : TAUGHT_NUMBERS;
}

/** The count-based play for a hard total, whatever the count is right now. */
export function countPlayFor(
  total: number,
  against: number,
  { plays }: CountNumbers = TAUGHT_NUMBERS,
): CountPlay | undefined {
  return plays.find((play) => play.total === total && play.against === against);
}
