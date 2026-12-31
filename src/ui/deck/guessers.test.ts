import { describe, expect, test } from 'vitest';
import type { Card } from '../../engine/card.ts';
import { countOf, luck, someDecks, type Guesser } from '../../progress/testing/guessers.ts';

/**
 * Cleverer robots than the ones beside the deck's own code, on more decks. None of them counts, and
 * none may get a time that could be a best one more than 1 time in 20.
 */
const MOST = 1 / 20;
const DECKS = someDecks(10_000, 7);
/** What they can still add up when they're asked, and nothing before that. */
const last = (since: readonly Card[], many: number) => countOf(since.slice(-many));

describe('somebody clever who doesn’t count', () => {
  test('gets no further by adding up the last few cards, or by what they were told', () => {
    const guessers: Record<string, Guesser> = {
      'the last card, twice over': ({ before, since }) => before + 2 * last(since, 1),
      'the last three': ({ before, since }) => before + last(since, 3),
      'the last eight': ({ before, since }) => before + last(since, 8),
      // Whatever it is, the rest of the deck has to bring it back to zero.
      'back to where it was': ({ question, before }) =>
        question === 0 ? 4 : question === 1 ? before - 4 : -Math.sign(before),
      'no change': ({ before }) => Math.max(-1, Math.min(1, before)),
    };
    // All of these are simple, so there has to be plenty of room.
    for (const [who, guesser] of Object.entries(guessers)) {
      expect(luck(guesser, DECKS), who).toBeLessThan(MOST / 2);
    }
  });

  test('gets no further with the best answer there is to the last cards, at the stops and at the end', () => {
    for (const many of [3, 7, 12]) {
      // Somebody who has seen thousands of these decks, and knows what was right most often.
      const known = new Map<string, Map<number, number>>();
      const key: (told: Parameters<Guesser>[0]) => string = ({ question, before, since }) => {
        const all = since.length <= many;
        return `${question} ${all} ${Math.floor(since.length / 3)} ${last(since, many)} ${Math.sign(before)}`;
      };
      luck(
        (told) => {
          const right = told.before + countOf(told.since);
          const learned = known.get(key(told)) ?? new Map<number, number>();
          known.set(key(told), learned);
          // The last card is one of three. At a stop it's how much the count has changed.
          const what = told.question === 2 ? right : right - told.before;
          learned.set(what, (learned.get(what) ?? 0) + 1);
          return right;
        },
        someDecks(25_000, 12),
      );
      const often = luck((told) => {
        const learned = [...(known.get(key(told)) ?? [[0, 1] as const])];
        const [likeliest] = learned.toSorted(([, one], [, other]) => other - one)[0]!;
        return told.question === 2 ? likeliest : told.before + likeliest;
      }, DECKS);
      expect(often, `the last ${many}`).toBeLessThan(MOST);
      // It's more than somebody gets who only says a number, so remembering does help.
      expect(often, `the last ${many}`).toBeGreaterThan(1 / 500);
    }
  });
});
