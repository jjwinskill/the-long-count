import { describe, expect, test } from 'vitest';
import {
  blackjackWins,
  dollars,
  insuranceCost,
  insuranceWins,
  isAmount,
  isWholeDollars,
} from './money.ts';

test('money is kept in whole cents', () => {
  expect([dollars(5), dollars(7.5), dollars(1.1), dollars(0)]).toEqual([500, 750, 110, 0]);
});

describe('what counts as an amount', () => {
  test('nothing at all does, and so does a million dollars', () => {
    expect([0, 1, dollars(1_000_000)].map(isAmount)).toEqual([true, true, true]);
  });

  test('parts of a cent, less than nothing, and nonsense do not', () => {
    expect([0.5, -1, NaN, Infinity].map(isAmount)).toEqual([false, false, false, false]);
  });

  test('whole dollars have no cents', () => {
    expect([dollars(5), dollars(5.5), 0].map(isWholeDollars)).toEqual([true, false, true]);
  });
});

describe('payouts', () => {
  test('3 to 2 wins $7.50 on $5, and 6 to 5 wins only $6', () => {
    expect(blackjackWins(dollars(5), '3-to-2')).toBe(dollars(7.5));
    expect(blackjackWins(dollars(5), '6-to-5')).toBe(dollars(6));
  });

  test('insurance costs half the bet and wins 2 to 1', () => {
    expect(insuranceCost(dollars(5))).toBe(dollars(2.5));
    expect(insuranceWins(dollars(2.5))).toBe(dollars(5));
  });

  test('every whole-dollar bet up to $2,000 pays an exact number of cents', () => {
    const bets = Array.from({ length: 2000 }, (_, i) => dollars(i + 1));
    const inexact = bets.filter(
      (bet) =>
        !isAmount(blackjackWins(bet, '3-to-2')) ||
        !isAmount(blackjackWins(bet, '6-to-5')) ||
        !isAmount(insuranceCost(bet)),
    );
    expect(inexact).toEqual([]);
    // 1.2 can't be stored exactly, which is why this isn't worked out as bet x 1.2.
    expect(blackjackWins(dollars(1_000_001), '6-to-5')).toBe(120_000_120);
  });
});
