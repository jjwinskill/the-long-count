import { describe, expect, test } from 'vitest';
import { decksOf } from './card.ts';
import { seededRandom, shuffle } from './shuffle.ts';

const name = ({ rank, suit }: { rank: string; suit: string }) => rank + suit;

describe('shuffling', () => {
  test('keeps every card, and leaves the cards it was given alone', () => {
    const deck = decksOf(1);
    const shuffled = shuffle(deck, seededRandom(1));
    expect(shuffled.map(name)).not.toEqual(deck.map(name));
    expect(shuffled.map(name).sort()).toEqual(deck.map(name).sort());
    expect(deck).toEqual(decksOf(1));
  });

  test('every card is equally likely to end up in every place', () => {
    const cards = decksOf(1).slice(0, 5);
    const random = seededRandom(1964);
    const times = 50_000;
    const seen = new Map<string, number>();
    for (let i = 0; i < times; i++) {
      shuffle(cards, random).forEach((card, place) => {
        const key = `${name(card)} in place ${place}`;
        seen.set(key, (seen.get(key) ?? 0) + 1);
      });
    }
    expect(seen.size).toBe(25);
    // Each should come up 10,000 times, give or take about 90.
    const furthest = Math.max(...[...seen.values()].map((count) => Math.abs(count - times / 5)));
    expect(furthest).toBeLessThan(400);
  });
});

describe('seeded random numbers', () => {
  test('one seed always gives the same numbers, so that results can be repeated', () => {
    const random = seededRandom(7);
    const again = seededRandom(7);
    const numbers = Array.from({ length: 5 }, random);
    expect(numbers.map((number) => Math.floor(number * 1e6))).toEqual(PINNED);
    expect(Array.from({ length: 5 }, again)).toEqual(numbers);
  });

  test('they spread evenly from 0 up to 1', () => {
    const random = seededRandom(3);
    const tenths = Array.from({ length: 10 }, () => 0);
    for (let i = 0; i < 100_000; i++) tenths[Math.floor(random() * 10)]! += 1;
    expect(tenths).toHaveLength(10);
    // Each should come up 10,000 times, give or take about 95.
    expect(Math.min(...tenths)).toBeGreaterThan(9_600);
    expect(Math.max(...tenths)).toBeLessThan(10_400);
  });
});

/** The first five numbers for seed 7, in millionths, worked out separately in Python. */
const PINNED = [480716, 172724, 405967, 922656, 684528];
