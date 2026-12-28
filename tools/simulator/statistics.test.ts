import { describe, expect, test } from 'vitest';
import { seededRandom } from '../../src/engine/shuffle.ts';
import { difference, measure, quantile, share, swing, WON_PER_ROUND } from './statistics.ts';
import type { Sums } from './tasks.ts';

const SEED = 1964;

/** One round at a time that wins or loses 1. `chance` is how often it wins. */
function coins(random: () => number, chance: number, rounds: number): Sums {
  const sums = { rounds: 0, bet: 0, won: 0, squared: 0 };
  for (let round = 0; round < rounds; round++) {
    const won = random() < chance ? 1 : -1;
    sums.rounds += 1;
    sums.bet += 1;
    sums.won += won;
    sums.squared += won * won;
  }
  return sums;
}

describe('a margin of error', () => {
  test('holds the truth about 19 times in 20', () => {
    const random = seededRandom(SEED);
    const truth = 0.1;
    let held = 0;
    for (let run = 0; run < 1_000; run++) {
      const chunks = Array.from({ length: 50 }, () => coins(random, 0.55, 40));
      const { value, margin } = measure(chunks, WON_PER_ROUND);
      if (Math.abs(value - truth) <= margin) held += 1;
    }
    expect(held).toBeGreaterThan(930);
    expect(held).toBeLessThan(970);
  });

  test('is right for a difference too, and far smaller when both had the same luck', () => {
    const luck = seededRandom(SEED);
    const other = seededRandom(SEED + 1);
    let held = 0;
    let smaller = 0;
    for (let run = 0; run < 1_000; run++) {
      const shared = Array.from({ length: 50 }, () => coins(luck, 0.55, 400));
      const alone = Array.from({ length: 50 }, () => coins(other, 0.5, 40));
      // The same rounds, and then something else on top that wins nothing on average.
      const both = shared.map((sums, chunk) => ({ ...sums, won: sums.won + alone[chunk]!.won }));
      const { value, margin } = difference(both, shared, WON_PER_ROUND);
      if (Math.abs(value) <= margin) held += 1;
      if (margin < measure(shared, WON_PER_ROUND).margin / 2) smaller += 1;
    }
    expect(held).toBeGreaterThan(930);
    expect(held).toBeLessThan(970);
    expect(smaller).toBeGreaterThan(990);
  });

  test('is right for a share of tries', () => {
    const random = seededRandom(SEED);
    let held = 0;
    for (let run = 0; run < 1_000; run++) {
      let times = 0;
      for (let one = 0; one < 400; one++) if (random() < 0.7) times += 1;
      const { value, margin } = share(times, 400);
      if (Math.abs(value - 0.7) <= margin) held += 1;
    }
    expect(held).toBeGreaterThan(930);
    expect(held).toBeLessThan(970);
  });
});

describe('summing up', () => {
  test('the usual swing is the standard deviation of one round', () => {
    // Results of 1, 2, 3 and 6 average 3, and are off by 2, 1, 0 and 3.
    const chunks = [
      { rounds: 3, bet: 3, won: 6, squared: 14 },
      { rounds: 1, bet: 1, won: 6, squared: 36 },
    ];
    expect(swing(chunks)).toBeCloseTo(Math.sqrt((4 + 1 + 0 + 9) / 4), 10);
  });

  test('the middle one is in the middle by size, not by place', () => {
    const values = [100, 9, 20, 3, 1];
    expect([0, 0.5, 0.75, 1].map((part) => quantile(values, part))).toEqual([1, 9, 20, 100]);
    expect(values[0]).toBe(100);
  });
});
