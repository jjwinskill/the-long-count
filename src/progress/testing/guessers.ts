import { hiLoValue } from '../../counting/hi-lo.ts';
import type { Card } from '../../engine/card.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import {
  deckToCount,
  giveCount,
  newRun,
  resultOf,
  turnOver,
  type DeckRun,
  type DeckToCount,
} from '../deck-clock.ts';

/** Robots that turn over a deck without counting it, to see how often that's good enough. */

/** Turns cards at this pace until the count is asked for. Says what the clock is at. */
export function turnOn(run: DeckRun, now: number, each = 400): number {
  let at = now;
  while (turnOver(run, at)) at += each;
  // The last one was turned, and the one after it wasn't.
  return at - each;
}

export const countOf = (cards: readonly Card[]) =>
  cards.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);

/** What somebody says who hasn't counted, from what they know by then. */
export type Guesser = (told: {
  /** 0 and 1 at the stops, and 2 at the end. */
  question: number;
  /** The right count at the last stop, which they were told there. 0 before the first. */
  before: number;
  /** The cards since then, as far as they happened to look at them. */
  since: readonly Card[];
}) => number;

/** So many decks to try it on. The same ones for the same seed. */
export function someDecks(many: number, seed: number): DeckToCount[] {
  const random = seededRandom(seed);
  return Array.from({ length: many }, () => deckToCount(random));
}

/** How often every answer is right, so that it could be a best time. */
export function luck(guess: Guesser, decks: readonly DeckToCount[]): number {
  const won = decks.filter((deck) => {
    const run = newRun(deck);
    let [before, seen] = [0, 0];
    while (!resultOf(run)) {
      turnOn(run, 0, 60);
      const { count, verdicts } = run;
      giveCount(run, guess({ question: verdicts.length, before, since: count.seen.slice(seen) }));
      [before, seen] = [count.running, count.seen.length];
    }
    return resultOf(run)!.right;
  });
  return won.length / decks.length;
}
