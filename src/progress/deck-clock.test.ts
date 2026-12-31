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
  type DeckRun,
} from './deck-clock.ts';

/** What a clock says that somebody else reads. Nothing here goes by how much that is. */
const START = 5_000;

/** Turns cards at this pace until the count is asked for. Says what the clock is at. */
function turnOn(run: DeckRun, now: number, each = 400): number {
  let at = now;
  while (turnOver(run, at)) at += each;
  // The last one was turned, and the one after it wasn't.
  return at - each;
}

const countOf = (cards: readonly Card[]) =>
  cards.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);
const written = (cards: readonly Card[]) => cards.map(({ rank, suit }) => rank + suit).join(' ');
const share = (all: readonly boolean[]) => all.filter(Boolean).length / all.length;

describe('a deck to count', () => {
  test('is one whole deck in another order each time, and the same one for the same seed', () => {
    const decks = Array.from({ length: 40 }, (_, seed) => deckToCount(seededRandom(seed)));
    const whole = written(decksOf(1)).split(' ').toSorted();
    for (const { cards } of decks) expect(written(cards).split(' ').toSorted()).toEqual(whole);
    expect(new Set(decks.map(({ cards }) => written(cards))).size).toBe(40);
    expect(deckToCount(seededRandom(7))).toEqual(decks[7]);
  });

  test('stops once somewhere in the middle, where the count is anything from −6 to +6', () => {
    const random = seededRandom(68);
    const decks = Array.from({ length: 2_600 }, () => deckToCount(random));
    const places = decks.map(({ stopsAfter }) => stopsAfter);
    expect([Math.min(...places), Math.max(...places)]).toEqual([24, 44]);
    // Every place comes up about as often as any other. 124 of each would be exactly even.
    for (let place = 24; place <= 44; place++) {
      const times = places.filter((one) => one === place).length;
      expect(times, `after ${place} cards`).toBeGreaterThan(80);
      expect(times, `after ${place} cards`).toBeLessThan(170);
    }
    const counts = decks.map(({ cards, stopsAfter }) => countOf(cards.slice(0, stopsAfter)));
    for (let count = -6; count <= 6; count++) {
      const times = counts.filter((one) => one === count).length;
      expect(times, `a count of ${count}`).toBeGreaterThan(150);
      expect(times, `a count of ${count}`).toBeLessThan(250);
    }
    expect(counts.filter((one) => Math.abs(one) > 6)).toEqual([]);
  });
});

describe('counting it down', () => {
  test('asks at the stop and before the last card, and turns nothing over while it asks', () => {
    const deck = deckToCount(seededRandom(3));
    const run = newRun(deck);
    expect([topCard(run), run.asks, resultOf(run)]).toEqual([null, null, null]);
    // Nobody has asked yet, so this is no answer.
    giveCount(run, 0);
    expect(run.verdicts).toEqual([]);

    const at = turnOn(run, START);
    expect(run.asks).toBe('at the stop');
    expect(run.count.seen).toEqual(deck.cards.slice(0, deck.stopsAfter));
    expect(topCard(run)).toEqual(deck.cards[deck.stopsAfter - 1]);
    expect(run.count).toMatchObject({
      running: countOf(deck.cards.slice(0, deck.stopsAfter)),
      cardsLeft: 52 - deck.stopsAfter,
    });
    giveCount(run, run.count.running);
    expect([run.asks, resultOf(run)]).toEqual([null, null]);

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
    const { stopsAfter } = run.deck;
    const stop = turnOn(run, START, 300);
    giveCount(run, 0);
    // A long look at the answer, and at the last card before the clock goes on.
    turnOn(run, stop + 60_000, 500);
    giveCount(run, 0);
    // Between the cards before the stop, and between those after it.
    const spent = 300 * (stopsAfter - 1) + 500 * (TO_TURN - stopsAfter - 1);
    expect(run.spent).toBe(spent);
    expect(resultOf(run)!.tenths).toBe(spent / 100);
  });

  test('is only right when both counts are, and goes on from the right one after a wrong one', () => {
    const played = (first: number, second: number) => {
      const run = newRun(deckToCount(seededRandom(5)));
      turnOn(run, START);
      giveCount(run, run.count.running + first);
      turnOn(run, START);
      giveCount(run, run.count.running + second);
      return run;
    };
    const right = [played(0, 0), played(1, 0), played(0, -1), played(2, 3)].map(
      (run) => resultOf(run)!.right,
    );
    expect(right).toEqual([true, false, false, false]);

    const { verdicts, deck } = played(1, -1);
    const [stop, end] = verdicts.map(({ again }) => again!);
    // The cards since the player last had it right: all of them at first, and then only the rest.
    expect([stop!.from, stop!.steps.length]).toEqual([0, deck.stopsAfter]);
    expect(end!.from).toBe(countOf(deck.cards.slice(0, deck.stopsAfter)));
    expect(end!.steps.map(({ card }) => card)).toEqual(deck.cards.slice(deck.stopsAfter, TO_TURN));
    expect(verdicts.map(({ grade }) => grade.answer - grade.best)).toEqual([1, -1]);
  });
});

/** Somebody who gives an answer without having counted. `seen` are the cards they happened to look at. */
interface Guesser {
  at: (stop: { place: number; seen: readonly Card[] }) => number;
  end: (told: { right: boolean; count: number; seen: readonly Card[] }) => number;
}

/** How often both guesses are right, so that it could be a best time. */
function luck({ at, end }: Guesser, seed: number, tries = 4_000): number {
  const random = seededRandom(seed);
  const won = Array.from({ length: tries }, () => {
    const run = newRun(deckToCount(random));
    turnOn(run, 0, 60);
    const { seen } = run.count;
    giveCount(run, at({ place: seen.length, seen }));
    const [{ grade }] = run.verdicts as [DeckRun['verdicts'][0]];
    turnOn(run, 0, 60);
    giveCount(run, end({ right: grade.right, count: grade.best, seen: run.count.seen }));
    return resultOf(run)!.right;
  });
  return share(won);
}

describe('somebody who never counts', () => {
  /** What the task sets: at most 1 try in 20. */
  const MOST = 1 / 20;

  test('hardly ever gets a time that counts, whatever they always say', () => {
    for (const first of [-6, -3, -1, 0, 1, 2, 6]) {
      for (const second of [-1, 0, 1]) {
        const often = luck({ at: () => first, end: () => second }, 100 * first + second, 1_500);
        expect(often, `${first}, then ${second}`).toBeLessThan(MOST);
      }
    }
  });

  test('gets no further by going by the place, by the last cards, or by what they’re told', () => {
    const last = (seen: readonly Card[], many: number) => countOf(seen.slice(-many));
    const guessers: Record<string, Guesser> = {
      // The count strays further from zero in the middle of a deck than near its end.
      'by the place': { at: ({ place }) => (place < 34 ? 4 : 1), end: () => -1 },
      'the last card, twice over': {
        at: ({ seen }) => 2 * last(seen, 1),
        end: ({ seen }) => last(seen, 1),
      },
      'the last three cards': {
        at: ({ seen }) => last(seen, 3),
        end: ({ seen }) => Math.sign(last(seen, 3)),
      },
      'the last eight cards': {
        at: ({ seen }) => last(seen, 8),
        end: ({ seen }) => -Math.sign(last(seen, 8)),
      },
      // Whatever the count was at the stop, the rest of the deck has to bring it back to zero.
      'back to where it was': { at: () => 5, end: ({ count }) => Math.sign(count) },
      'the other way': { at: () => -4, end: ({ count }) => -Math.sign(count) },
    };
    for (const [who, guesser] of Object.entries(guessers)) {
      expect(luck(guesser, 7), who).toBeLessThan(MOST);
    }
  });

  test('gets no further even with the best answer there is for the last twelve cards and the place', () => {
    // Somebody who has seen thousands of these decks, and knows which count was the likeliest.
    const random = seededRandom(12);
    const key = (place: number, seen: readonly Card[]) =>
      `${Math.floor(place / 4)} ${countOf(seen.slice(-12))}`;
    const seenBefore = new Map<string, Map<number, number>>();
    for (let deck = 0; deck < 12_000; deck++) {
      const { cards, stopsAfter } = deckToCount(random);
      const seen = cards.slice(0, stopsAfter);
      const counts = seenBefore.get(key(stopsAfter, seen)) ?? new Map<number, number>();
      seenBefore.set(key(stopsAfter, seen), counts);
      counts.set(countOf(seen), (counts.get(countOf(seen)) ?? 0) + 1);
    }
    const at: Guesser['at'] = ({ place, seen }) => {
      const counts = [...(seenBefore.get(key(place, seen)) ?? [[0, 1] as const])];
      return counts.toSorted(([, one], [, other]) => other - one)[0]![0];
    };
    const often = luck({ at, end: ({ count }) => -Math.sign(count) }, 13, 12_000);
    expect(often).toBeLessThan(MOST);
    // It's more than somebody gets who only says a number, so remembering does help a little.
    expect(often).toBeGreaterThan(1 / 39);
  });

  test('is right about the last card 1 time in 3 at the most, even with the right count at the stop', () => {
    const told = (end: Guesser['end']) => {
      const random = seededRandom(9);
      return share(
        Array.from({ length: 4_000 }, () => {
          const run = newRun(deckToCount(random));
          turnOn(run, 0);
          const count = run.count.running;
          giveCount(run, count);
          turnOn(run, 0);
          giveCount(run, end({ right: true, count, seen: run.count.seen }));
          return resultOf(run)!.right;
        }),
      );
    };
    const ways = [() => 0, () => 1, () => -1, ({ count }: { count: number }) => Math.sign(count)];
    for (const way of ways) expect(told(way)).toBeCloseTo(1 / 3, 1);
  });
});
