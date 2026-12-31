import { describe, expect, test } from 'vitest';
import { hiLoValue } from '../counting/hi-lo.ts';
import { decksOf, type Card } from '../engine/card.ts';
import { seededRandom } from '../engine/shuffle.ts';
import {
  deckToCount,
  giveCount,
  newRun,
  resultOf,
  topCard,
  TO_TURN,
  turnOver,
} from './deck-clock.ts';
import { countOf, luck, someDecks, turnOn } from './testing/guessers.ts';

/** What a clock says that somebody else reads. Nothing here goes by how much that is. */
const START = 5_000;

const written = (cards: readonly Card[]) => cards.map(({ rank, suit }) => rank + suit).join(' ');

describe('a deck to count', () => {
  test('is one whole deck in another order each time, and the same one for the same seed', () => {
    const decks = Array.from({ length: 40 }, (_, seed) => deckToCount(seededRandom(seed)));
    const whole = written(decksOf(1)).split(' ').toSorted();
    for (const { cards } of decks) expect(written(cards).split(' ').toSorted()).toEqual(whole);
    expect(new Set(decks.map(({ cards }) => written(cards))).size).toBe(40);
    expect(deckToCount(seededRandom(7))).toEqual(decks[7]);
  });

  test('stops twice where nobody knows, and the count there can be anything from −6 to +6', () => {
    const decks = someDecks(1_300, 68);
    // Every place comes up about as often as any other. 144 of each would be exactly even.
    for (const [at, [from, to]] of [[14, 22] as const, [30, 38] as const].entries()) {
      const places = decks.map(({ stops }) => stops[at]!);
      expect([Math.min(...places), Math.max(...places)]).toEqual([from, to]);
      for (let place = from; place <= to; place++) {
        const times = places.filter((one) => one === place).length;
        expect(times, `after ${place} cards`).toBeGreaterThan(100);
        expect(times, `after ${place} cards`).toBeLessThan(190);
      }
    }
    expect(decks.every(({ stops }) => stops.length === 2)).toBe(true);
    // The count at the first stop, and what it changes by up to the second. Here 100 would be even.
    const first = decks.map(({ cards, stops }) => countOf(cards.slice(0, stops[0])));
    const second = decks.map(({ cards, stops }) => countOf(cards.slice(...stops)));
    for (const counts of [first, second]) {
      for (let count = -6; count <= 6; count++) {
        const times = counts.filter((one) => one === count).length;
        expect(times, `a change of ${count}`).toBeGreaterThan(60);
        expect(times, `a change of ${count}`).toBeLessThan(145);
      }
      expect(counts.filter((one) => Math.abs(one) > 6)).toEqual([]);
    }
    const there = decks.map((_, deck) => Math.abs(first[deck]! + second[deck]!));
    expect(Math.max(...there)).toBe(9);
  });
});

describe('counting it down', () => {
  test('asks at each stop and before the last card, and turns nothing over while it asks', () => {
    const deck = deckToCount(seededRandom(3));
    const run = newRun(deck);
    expect([topCard(run), run.asks, resultOf(run)]).toEqual([null, null, null]);
    // Nobody has asked yet, so this is no answer.
    giveCount(run, 0);
    expect(run.verdicts).toEqual([]);

    let at = START;
    for (const stop of deck.stops) {
      at = turnOn(run, at + 9_000);
      expect(run.asks).toBe('at a stop');
      expect(run.count.seen).toEqual(deck.cards.slice(0, stop));
      expect(topCard(run)).toEqual(deck.cards[stop - 1]);
      expect(run.count).toMatchObject({
        running: countOf(deck.cards.slice(0, stop)),
        cardsLeft: 52 - stop,
      });
      giveCount(run, run.count.running);
      expect([run.asks, resultOf(run)]).toEqual([null, null]);
    }

    turnOn(run, at + 9_000);
    expect([run.asks, run.count.seen.length]).toEqual(['at the end', TO_TURN]);
    giveCount(run, run.count.running);
    expect(resultOf(run)).toMatchObject({ right: true, last: deck.cards[51] });
    expect(turnOver(run, at + 99_000)).toBe(false);
    expect(run.count.seen).toHaveLength(TO_TURN);
    // A whole deck comes to zero, so the count says what the last card is.
    expect(run.count.running + hiLoValue(deck.cards[51]!.rank)).toBe(0);
  });

  test('takes the time from the first card on, and not while the count is asked for', () => {
    const run = newRun(deckToCount(seededRandom(4)));
    const [first, second] = run.deck.stops as [number, number];
    let at = turnOn(run, START, 300);
    giveCount(run, 0);
    // A long look at the answer, and at the last card before the clock goes on.
    at = turnOn(run, at + 60_000, 500);
    giveCount(run, 0);
    turnOn(run, at + 60_000, 700);
    giveCount(run, 0);
    // Between the cards up to each stop, and not from a stop to the card after it.
    const spent = 300 * (first - 1) + 500 * (second - first - 1) + 700 * (TO_TURN - second - 1);
    expect(run.spent).toBe(spent);
    expect(resultOf(run)!.tenths).toBe(spent / 100);
  });

  test('is only right when every count is, and goes on from the right one after a wrong one', () => {
    const played = (...off: number[]) => {
      const run = newRun(deckToCount(seededRandom(5)));
      for (const mistake of off) {
        turnOn(run, START);
        giveCount(run, run.count.running + mistake);
      }
      return run;
    };
    const right = [played(0, 0, 0), played(1, 0, 0), played(0, 1, 0), played(0, 0, -1)].map(
      (run) => resultOf(run)!.right,
    );
    expect(right).toEqual([true, false, false, false]);

    const { verdicts, deck } = played(1, 0, -1);
    const [first, second] = deck.stops as [number, number];
    // The cards since the player last had it right: all of them at first, and then only the rest.
    expect(verdicts.map(({ again }) => again && [again.from, again.steps.length])).toEqual([
      [0, first],
      null,
      [countOf(deck.cards.slice(0, second)), TO_TURN - second],
    ]);
    expect(verdicts[2]!.again!.steps.map(({ card }) => card)).toEqual(
      deck.cards.slice(second, TO_TURN),
    );
    expect(verdicts.map(({ grade }) => grade.answer - grade.best)).toEqual([1, 0, -1]);
  });
});

describe('somebody who never counts', () => {
  /** What the plan asks for: at most 1 try in 20. `src/ui/deck/guessers.test.ts` has cleverer ones. */
  const MOST = 1 / 20;

  test('hardly ever gets a time that counts, whatever they always say', () => {
    const decks = someDecks(1_500, 20);
    for (const change of [-6, -1, 0, 1, 6]) {
      for (const end of [-1, 0, 1]) {
        const often = luck(({ question, before }) => (question < 2 ? before + change : end), decks);
        expect(often, `${change} more at each stop, then ${end}`).toBeLessThan(MOST / 5);
      }
    }
    // Somebody who counts gets one every time.
    expect(luck(({ before, since }) => before + countOf(since), decks)).toBe(1);
  });

  test('is right about the last card 1 time in 3, even with the right count at both stops', () => {
    const decks = someDecks(1_500, 21);
    const ends: ((count: number) => number)[] = [() => 0, () => 1, () => -1, Math.sign];
    for (const end of [...ends, (count: number) => -Math.sign(count)]) {
      const often = luck(
        ({ question, before, since }) => (question < 2 ? before + countOf(since) : end(before)),
        decks,
      );
      expect(often).toBeCloseTo(1 / 3, 1);
    }
  });
});
