import { describe, expect, test } from 'vitest';
import { seededRandom } from '../../src/engine/shuffle.ts';
import {
  BET_PER_ROUND,
  difference,
  measure,
  quantile,
  ratio,
  share,
  shareDifference,
  swing,
  WON_PER_BET,
  WON_PER_ROUND,
} from './statistics.ts';
import type { Sums } from './tasks.ts';

const SEED = 1964;

/**
 * Out of 1,000 runs that's 950, and by chance alone nearly always from 922 to 978, which is four
 * standard deviations either way.
 */
function aboutNineteenInTwenty(held: number): boolean {
  return held >= 922 && held <= 978;
}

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

describe('a rate', () => {
  test('counts every round the same, however the rounds are spread over the chunks', () => {
    // One round that wins 1, and three that win nothing.
    const chunks = [
      { rounds: 1, bet: 2, won: 1, squared: 1 },
      { rounds: 3, bet: 6, won: 0, squared: 0 },
    ];
    expect(
      [WON_PER_ROUND, BET_PER_ROUND, WON_PER_BET].map((rate) => measure(chunks, rate).value),
    ).toEqual([0.25, 2, 0.125]);
  });

  test('the difference between two is the first less the second', () => {
    const wins = (won: number) => [1, 2].map(() => ({ rounds: 10, bet: 10, won, squared: 10 }));
    expect(difference(wins(5), wins(2), WON_PER_ROUND).value).toBeCloseTo(0.3, 10);
    expect(ratio(wins(5), wins(2), WON_PER_ROUND).value).toBeCloseTo(2.5, 10);
    expect(shareDifference([true, true], [true, false]).value).toBe(0.5);
  });
});

describe('a margin of error', () => {
  test('holds the truth about 19 times in 20', () => {
    const random = seededRandom(SEED);
    const truth = 0.1;
    let held = 0;
    for (let run = 0; run < 1_000; run++) {
      // Some chunks are three times as long as others, as they are when they're sorted by count.
      const chunks = Array.from({ length: 50 }, (_, one) => coins(random, 0.55, one % 2 ? 20 : 60));
      const { value, margin } = measure(chunks, WON_PER_ROUND);
      if (Math.abs(value - truth) <= margin) held += 1;
    }
    expect(held).toSatisfy(aboutNineteenInTwenty);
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
    expect(held).toSatisfy(aboutNineteenInTwenty);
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
    expect(held).toSatisfy(aboutNineteenInTwenty);
  });
});

describe('how many times as much', () => {
  test('is right 19 times in 20 when both runs had the same luck', () => {
    const luck = seededRandom(SEED);
    const other = seededRandom(SEED + 1);
    let held = 0;
    for (let run = 0; run < 1_000; run++) {
      const shared = Array.from({ length: 50 }, () => coins(luck, 0.6, 200));
      const alone = Array.from({ length: 50 }, () => coins(other, 0.7, 200));
      // Wins 0.2 a round, and then 0.4 on top.
      const both = shared.map((sums, chunk) => ({ ...sums, won: sums.won + alone[chunk]!.won }));
      const { value, margin } = ratio(both, shared, WON_PER_ROUND);
      if (Math.abs(value - 3) <= margin) held += 1;
    }
    expect(held).toSatisfy(aboutNineteenInTwenty);
  });
});

describe('how much more often something happened', () => {
  test('counts only the tries that came out differently, both in the difference and the margin', () => {
    const random = seededRandom(SEED);
    let held = 0;
    let smaller = 0;
    for (let run = 0; run < 1_000; run++) {
      // The second player makes it in half of the tries, and the first in 1 in 20 of the rest too.
      const second = Array.from({ length: 800 }, () => random() < 0.5);
      const first = second.map((made) => random() < 0.05 || made);
      const { value, margin } = shareDifference(first, second);
      if (Math.abs(value - 0.025) <= margin) held += 1;
      if (margin < share(400, 800).margin / 2) smaller += 1;
    }
    expect(held).toSatisfy(aboutNineteenInTwenty);
    expect(smaller).toBe(1_000);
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
