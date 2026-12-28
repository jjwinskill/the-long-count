import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import {
  bestBet,
  leastRaise,
  mostToBet,
  RUNNING_COUNT_BETS,
  stepForBet,
  stepForCount,
  TRUE_COUNT_BETS,
} from './bets.ts';
import type { Hand, Seat } from '../engine/table.ts';

const FIVE = dollars(5);

describe('the bet tables', () => {
  test('level 5 goes by the running count: $5, then $10, $15 and $20', () => {
    const bets = [-9, 0, 1, 2, 3, 4, 20].map((count) => bestBet(RUNNING_COUNT_BETS, count, FIVE));
    expect([RUNNING_COUNT_BETS.by, ...bets]).toEqual([
      'running',
      ...[5, 5, 10, 15, 20, 20, 20].map(dollars),
    ]);
  });

  test('from level 6 it goes by the true count: 1, 2, 4, then 8 times the smallest bet', () => {
    const bets = [-9, 0, 1, 2, 3, 4, 5, 20].map((count) => bestBet(TRUE_COUNT_BETS, count, FIVE));
    expect([TRUE_COUNT_BETS.by, ...bets]).toEqual([
      'true',
      ...[5, 5, 5, 10, 20, 40, 40, 40].map(dollars),
    ]);
  });

  test('a bet table is measured in smallest bets, so it works in every town', () => {
    expect([25, 50, 10_000].map((least) => bestBet(TRUE_COUNT_BETS, 3, dollars(least)))).toEqual(
      [100, 200, 40_000].map(dollars),
    );
  });

  test('nobody is told to bet more than they have, or less than the smallest bet', () => {
    const advice = (most: number) => bestBet(TRUE_COUNT_BETS, 4, FIVE, dollars(most));
    expect([40, 39, 6, 5, 3].map(advice)).toEqual([40, 39, 6, 5, 5].map(dollars));
  });
});

describe('steps of a bet table', () => {
  test('every count is on a step, and the last one has no end', () => {
    const steps = [-9, 1, 2, 3, 4, 50].map((count) => stepForCount(TRUE_COUNT_BETS, count));
    expect(steps).toEqual([0, 0, 1, 2, 3, 3]);
  });

  test('a bet is on the highest step it reaches, however big it is', () => {
    const step = (bet: number) => stepForBet(TRUE_COUNT_BETS, dollars(bet), FIVE);
    expect([5, 9, 10, 19, 20, 39, 40, 5000].map(step)).toEqual([0, 0, 1, 1, 2, 2, 3, 3]);
  });

  test('no bet is on no step', () => {
    const steps = [RUNNING_COUNT_BETS, TRUE_COUNT_BETS].map((table) => stepForBet(table, 0, FIVE));
    expect(steps).toEqual([-1, -1]);
  });
});

describe('raising a bet', () => {
  test('takes at least twice the smallest bet, or everything when that is less', () => {
    const least = [100, 10, 9, 5, 2].map((most) => leastRaise(FIVE, dollars(most)));
    expect(least).toEqual([10, 10, 9, 5, 5].map(dollars));
  });

  test('the most a seat can bet is its cash and its bet together, in whole dollars', () => {
    const seat = (cash: number, bet?: number): Seat => ({
      cash: dollars(cash),
      hands: bet === undefined ? [] : [{ bet: dollars(bet), cards: [] } as unknown as Hand],
      insurance: null,
    });
    expect([seat(200), seat(7.5), seat(7.5, 10), seat(0, 5)].map(mostToBet)).toEqual(
      [200, 7, 17, 5].map(dollars),
    );
  });
});
