import type { Table } from '../engine/table.ts';

/**
 * Decks left means the cards still in the shoe. The dealer's face-down card has been dealt, so it
 * isn't one of them, and it isn't in the running count either until it's turned over.
 *
 * The game reads decks left to the nearest half deck and never finer. Less than half a deck is read
 * as half a deck. The true count is the running count divided by that, rounded down. Sources for
 * both are in docs/research/counting-math.md.
 */

const DECK = 52;
const HALF_DECK = DECK / 2;

/** Decks left as the game reads them. Halfway between two marks goes to the higher one. */
export function decksLeft(inShoe: number): number {
  return halfDecks(inShoe) / 2;
}

/** The game's true count, always a whole number. Rounding down makes -1.5 into -2. */
export function trueCount(running: number, inShoe: number): number {
  return Math.floor((running * 2) / halfDecks(inShoe));
}

function halfDecks(inShoe: number): number {
  return Math.max(1, Math.round(inShoe / HALF_DECK));
}

/** The finest reading that's asked for: whole decks at first, half decks later. */
export type Marks = 'whole' | 'half';

/**
 * How many cards there are to judge by eye. In the middle of a round, some players go by the shoe
 * and most go by the discard tray, which doesn't have this round's cards yet. Both are fair, so
 * this has two ends. Between rounds they're the same.
 */
export interface CardsLeft {
  /** Still in the shoe. */
  inShoe: number;
  /** Not in the discard tray. */
  notInTray: number;
}

/** The cards left at a table right now. */
export function cardsLeft(table: Table): CardsLeft {
  const inShoe = table.shoe.length - table.next;
  // If the dealer had to open new decks, the tray can't tell anyone anything.
  return { inShoe, notInTray: Math.max(inShoe, table.rules.decks * DECK - table.discards) };
}

/** How far past halfway to the next mark a fair pair of eyes can be: an eighth of a deck. */
const EYE = DECK / 8;

/**
 * Every reading of the decks left that a fair look could give, lowest first. It's the nearest mark,
 * and also the next one when the real amount is close to halfway between them. A player who's asked
 * for whole decks may also answer in half decks.
 */
export function fairReadings(cards: CardsLeft, marks: Marks): number[] {
  const readings: number[] = [];
  const most = Math.ceil(cards.notInTray / DECK) + 1;
  for (let decks = 0.5; decks <= most; decks += 0.5) {
    const whole = marks === 'whole' && Number.isInteger(decks);
    if (
      offBy(decks, cards) <= HALF_DECK / 2 + EYE ||
      (whole && offBy(decks, cards) <= HALF_DECK + EYE)
    ) {
      readings.push(decks);
    }
  }
  return readings;
}

/** How many cards a reading is away from the real amount. */
function offBy(decks: number, { inShoe, notInTray }: CardsLeft): number {
  // Half a deck is the lowest mark there is, however few cards are left.
  const least = Math.max(HALF_DECK, inShoe);
  return Math.max(0, least - decks * DECK, decks * DECK - Math.max(least, notInTray));
}

/** Whole numbers from `low` to `high`, both included. */
export interface Range {
  low: number;
  high: number;
}

/**
 * The true counts that a player with the right running count can fairly have. Usually it's only
 * one. When two readings of the decks left are fair, it runs from one answer to the other. The
 * answer from the exact number of cards is in it too, down to half a deck, so that nobody is marked
 * wrong for the truth.
 */
export function fairTrueCounts(running: number, cards: CardsLeft, marks: Marks): Range {
  const amounts = [
    Math.max(HALF_DECK, cards.inShoe),
    ...fairReadings(cards, marks).map((decks) => decks * DECK),
  ];
  // Multiplying first keeps it in whole numbers, so nothing is lost before it's rounded down.
  const answers = amounts.map((amount) => Math.floor((running * DECK) / amount));
  return { low: Math.min(...answers), high: Math.max(...answers) };
}
