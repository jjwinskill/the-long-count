import { describe, expect, test } from 'vitest';
import { COUNT_FACTS, type CountFacts } from './count-facts.ts';
import { chanceOfGoingBroke } from './going-broke.ts';
import { findLevel, LAST_NIGHT, MONEY_LEVELS } from './levels.ts';

/** Bets in smallest bets, each made once at this count. */
type Bets = [count: number, bet: number][];

const [hotSprings, reno] = COUNT_FACTS as [CountFacts, CountFacts, CountFacts];

/** A very short level at one of the game's tables, and somebody with this many smallest bets. */
function chance({ rules }: CountFacts, hands: number, has: number, bets: Bets): number {
  const level = { rules, smallestBet: 100, length: { ...findLevel(6).length, hands } };
  const staked = bets.map(([count, bet]) => ({ count, bet }));
  return chanceOfGoingBroke(level, staked, 100 * has);
}

/**
 * The same by going through everything that can happen, one hand after another. It takes far too
 * long for a real level, but there's nothing clever in it that could be wrong. `bets` has one for
 * each of the seven counts, in smallest bets.
 */
function goingThroughItAll(facts: CountFacts, hands: number, has: number, bets: number[]): number {
  const sum = (numbers: readonly number[]) => numbers.reduce((one, other) => one + other, 0);
  const all = sum(facts.results.map(([, share]) => share));
  const usual = sum(facts.results.map(([halves, share]) => (halves / 2) * (share / all)));
  const from = (left: number, now: number, count: number): number => {
    if (now < 1) return 1;
    if (left === 0) return 0;
    const more = (facts.edges[count]! / 100 - usual) / 2;
    const bet = Math.min(now, bets[count]!);
    return sum(
      facts.results.map(([halves, share]) => {
        const often = share / all + (halves === 2 ? more : halves === -2 ? -more : 0);
        const after = now + (bet * halves) / 2;
        if (after < 1) return often;
        const next = facts.next[count]!;
        // Without a hand to come, it doesn't matter what the count is.
        if (left === 1) return 0;
        return often * sum(next.map((goes, to) => (goes / sum(next)) * from(left - 1, after, to)));
      }),
    );
  };
  // A visit begins with a fresh shoe.
  return from(hands, has, 0);
}

describe('the chance of going broke', () => {
  test('is the same as going through everything that can happen', () => {
    const seven = (bets: number[]): Bets => bets.map((bet, count) => [count, bet]);
    const cases: [CountFacts, number, number, number[]][] = [
      [hotSprings, 1, 1, [1, 1, 1, 1, 1, 1, 1]],
      [reno, 1, 2, [1, 1, 1, 1, 1, 1, 1]],
      [hotSprings, 3, 3, [1, 2, 3, 4, 4, 4, 4]],
      [reno, 3, 6, [1, 1, 2, 4, 8, 8, 8]],
      [reno, 3, 5, [3, 1, 2, 3, 1, 1, 4]],
      // More than they have, on every hand.
      [hotSprings, 3, 4, [10, 10, 10, 10, 10, 10, 10]],
    ];
    const off = cases.map(
      ([facts, hands, has, bets]) =>
        chance(facts, hands, has, seven(bets)) - goingThroughItAll(facts, hands, has, bets),
    );
    expect(Math.max(...off.map(Math.abs))).toBeLessThan(1e-9);
    const all = cases.map(([facts, hands, has, bets]) => chance(facts, hands, has, seven(bets)));
    expect(Math.min(...all)).toBeGreaterThan(0.02);
    expect(Math.max(...all)).toBeLessThan(0.9);
  });

  test('goes up with bigger bets and more hands, and down with more money', () => {
    const inOrder = (chances: number[]) =>
      chances.every((one, index) => index === 0 || one > chances[index - 1]!);
    expect(inOrder([1, 2, 3].map((bet) => chance(reno, 6, 6, [[0, bet]])))).toBe(true);
    expect(inOrder([2, 5, 8].map((hands) => chance(reno, hands, 4, [[0, 2]])))).toBe(true);
    expect(inOrder([9, 6, 3].map((has) => chance(reno, 6, has, [[0, 2]])))).toBe(true);
  });

  test('is certain for somebody who can’t make the smallest bet, and nothing before any bet', () => {
    expect(chance(reno, 5, 0.99, [[0, 1]])).toBe(1);
    expect(chance(reno, 5, 1, [[0, 1]])).toBeLessThan(1);
    expect(chance(reno, 5, 1, [])).toBe(0);
  });

  test('goes by how often each count comes, and not by how often it came this time', () => {
    // The same bets at the same counts, once on a night of good counts and once on a poor one.
    const good: Bets = [[0, 1], ...Array<[number, number]>(9).fill([4, 3])];
    const poor: Bets = [...Array<[number, number]>(9).fill([0, 1]), [4, 3]];
    expect(chance(reno, 5, 4, good)).toBeCloseTo(chance(reno, 5, 4, poor), 10);
    // Two different bets at one count each come as often as they did.
    const [never, seldom, often, always] = [
      [[0, 1]],
      [
        [0, 1],
        [0, 1],
        [0, 1],
        [0, 3],
      ],
      [
        [0, 1],
        [0, 3],
      ],
      [[0, 3]],
    ].map((bets) => chance(reno, 5, 4, bets as Bets));
    expect(seldom).toBeGreaterThan(never!);
    expect(often).toBeGreaterThan(seldom!);
    expect(always).toBeGreaterThan(often!);
  });

  test('takes the nearest count for one that never came', () => {
    // Nothing between 1 and 5: then 2 and 3 go by the bet at 1, and 4 by the one at 5.
    const filled: Bets = [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 3],
      [5, 3],
      [6, 3],
    ];
    expect(
      chance(reno, 5, 4, [
        [1, 1],
        [5, 3],
      ]),
    ).toBeCloseTo(chance(reno, 5, 4, filled), 10);
    // The furthest counts are put together with everything beyond them.
    const ends: Bets = [
      [0, 1],
      [6, 3],
    ];
    expect(
      chance(reno, 5, 4, [
        [-9, 1],
        [15, 3],
      ]),
    ).toBeCloseTo(chance(reno, 5, 4, ends), 10);
  });

  test('is next to nothing for somebody with plenty, and never more than certain', () => {
    expect(chance(reno, 10, 60, [[0, 1]])).toBeLessThan(1e-6);
    const everything = chance(hotSprings, 40, 2, [[0, 50]]);
    expect(everything).toBeGreaterThan(0.99);
    expect(everything).toBeLessThanOrEqual(1);
  });

  test('is the same for the same share of the money, however rich somebody is', () => {
    // A fifth of what they have, on every hand. For the rich one that's in bigger steps.
    const [some, rich, richer] = [20, 2_000, 50_000].map((has) =>
      chance(reno, 12, has, [[0, has / 5]]),
    );
    expect(some).toBeGreaterThan(0.1);
    expect(Math.abs(rich! - some!)).toBeLessThan(0.004);
    expect(Math.abs(richer! - some!)).toBeLessThan(0.004);
  });

  test('takes bets that are nearly alike for the same, and keeps the odd big one apart', () => {
    const varied: Bets = [1, 1.2, 1.4, 1.6, 1.8, 2, 2.2, 8].map((bet) => [0, bet]);
    const exactly: Bets = [1, 1.7, 1.7, 1.7, 1.7, 1.7, 1.7, 8].map((bet) => [0, bet]);
    const [close, there] = [varied, exactly].map((bets) => chance(reno, 6, 8, bets));
    expect(Math.abs(close! - there!)).toBeLessThan(0.01);
    // Without the big one it's hardly ever.
    expect(chance(reno, 6, 8, varied.slice(0, -1))).toBeLessThan(there! / 3);
  });

  test('is there for every town, and says so when it’s missing for one', () => {
    for (const { rules } of COUNT_FACTS) {
      expect(MONEY_LEVELS.some((level) => level.rules === rules)).toBe(true);
    }
    const level = findLevel(9);
    expect(LAST_NIGHT.rules).toBe(level.rules);
    const elsewhere = { ...level, rules: { ...level.rules } };
    const bets = [{ count: 0, bet: 1 }];
    expect(() => chanceOfGoingBroke(elsewhere, bets, level.minimumCash)).toThrow('these rules');
  });
});
