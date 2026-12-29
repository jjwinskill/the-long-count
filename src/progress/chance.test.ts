import { expect, test } from 'vitest';
import { chanceAt } from './chance.ts';

const three = (random: () => number) => [random(), random(), random()];

test('a table that’s opened again goes on with the next number, from every source', () => {
  const whole = chanceAt(1964, 3);
  const [cards, moments, chatter] = [whole.cards, whole.moments, whole.chatter].map(three);
  const first = chanceAt(1964, 3);
  expect(first.drawn).toEqual({ cards: 0, moments: 0, chatter: 0 });
  first.cards();
  first.moments();
  first.moments();
  expect(first.drawn).toEqual({ cards: 1, moments: 2, chatter: 0 });

  const again = chanceAt(1964, 3, first.drawn);
  expect(again.cards()).toBe(cards![1]);
  expect(again.moments()).toBe(moments![2]);
  expect(again.chatter()).toBe(chatter![0]);
  expect(again.drawn).toEqual({ cards: 2, moments: 3, chatter: 1 });
  // What the first one had is left as it was.
  expect(first.drawn).toEqual({ cards: 1, moments: 2, chatter: 0 });
});

test('every table of every game has chance of its own, and so does each source at it', () => {
  const firsts = [1, 2, 9_999].flatMap((seed) =>
    [0, 1, 2, 3].flatMap((table) => {
      const { cards, moments, chatter } = chanceAt(1_000 * seed, table);
      return [cards(), moments(), chatter()];
    }),
  );
  expect(new Set(firsts).size).toBe(3 * 4 * 3);
});
