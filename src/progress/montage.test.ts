import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { findLevel, LEVELS, MONEY_LEVELS } from './levels.ts';
import { barePass, cashAfterMontage, montagePays, topGrades } from './montage.ts';

describe('a montage', () => {
  test('pays the step to the next minimum for a bare pass, and twice that for top grades', () => {
    const pays = LEVELS.map((level) => [
      montagePays(level, barePass(level)) / 100,
      montagePays(level, topGrades(level)) / 100,
    ]);
    expect(pays).toEqual([
      // Matchsticks aren't worth anything.
      [0, 0],
      [0, 0],
      [300, 600],
      [500, 1_000],
      [1_000, 2_000],
      [3_000, 6_000],
      [5_000, 10_000],
      [10_000, 20_000],
      [180_000, 360_000],
    ]);
  });

  test('pays in between for grades in between, and every grade counts the same', () => {
    // Level 6 passes at 90%, 85% and 95%, and its step is $3,000.
    const pay = (counts: number, bets: number, plays: number) =>
      montagePays(findLevel(6), { counts, bets, plays }) / 100;
    // One perfect grade out of three is a third of the way from $3,000 to $6,000.
    expect([pay(1, 0.85, 0.95), pay(0.9, 1, 0.95), pay(0.9, 0.85, 1)]).toEqual([
      4_000, 4_000, 4_000,
    ]);
    expect(pay(0.95, 0.925, 0.975)).toBe(4_500);
    // Bets aren't graded at level 4, so there each of the other two is half.
    expect(montagePays(findLevel(4), { counts: 1, bets: null, plays: 0.95 })).toBe(dollars(750));
  });

  test('never pays less than the step, even when a wrong count was let through', () => {
    // 15 right out of 16 is below level 9's line, so without a pass it would cost something.
    const pay = montagePays(findLevel(9), { counts: 15 / 16, bets: 0.95, plays: 0.98 });
    expect(pay).toBe(dollars(180_000));
  });

  test('pays whole dollars, whatever the grades are', () => {
    const odd = MONEY_LEVELS.map((level) =>
      montagePays(level, { counts: 37 / 38, bets: 28 / 31, plays: 53 / 54 }),
    );
    expect(odd.map((pay) => pay % dollars(1))).toEqual(Array(7).fill(0));
    expect(new Set(odd).size).toBe(7);
  });

  test('always gets a player to the next minimum, whatever happened at the table', () => {
    const level = findLevel(8);
    const bare = barePass(level);
    const after = [0, 4_000, 10_000, 11_000].map((cash) =>
      cashAfterMontage(level, bare, dollars(cash)),
    );
    expect(after).toEqual([20_000, 20_000, 20_000, 21_000].map(dollars));
  });
});
