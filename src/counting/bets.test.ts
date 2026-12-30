import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import {
  bestBet,
  betForCount,
  betTableFor,
  leastRaise,
  mostToBet,
  RUNNING_COUNT_BETS,
  stepForBet,
  stepForCount,
  TRUE_COUNT_BETS,
} from './bets.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import { between, callShuffle, placeBet } from './testing/decision.ts';
import type { Hand, Seat } from '../engine/table.ts';

const FIVE = dollars(5);

describe('the bet tables', () => {
  test('level 5 goes by the running count: $5, then $10, $15 and $20', () => {
    const bets = [-9, 0, 1, 2, 3, 4, 20].map((count) =>
      betForCount(RUNNING_COUNT_BETS, count, FIVE),
    );
    expect([RUNNING_COUNT_BETS.by, ...bets]).toEqual([
      'running',
      ...[5, 5, 10, 15, 20, 20, 20].map(dollars),
    ]);
  });

  test('from level 6 it goes by the true count: 1, 2, 4, then 8 times the smallest bet', () => {
    const bets = [-9, 0, 1, 2, 3, 4, 5, 20].map((count) =>
      betForCount(TRUE_COUNT_BETS, count, FIVE),
    );
    expect([TRUE_COUNT_BETS.by, ...bets]).toEqual([
      'true',
      ...[5, 5, 5, 10, 20, 40, 40, 40].map(dollars),
    ]);
  });

  test('a bet table is measured in smallest bets, so it works in every town', () => {
    expect(
      [25, 50, 10_000].map((least) => betForCount(TRUE_COUNT_BETS, 3, dollars(least))),
    ).toEqual([100, 200, 40_000].map(dollars));
  });

  test('nobody is told to bet more than they have, or less than the smallest bet', () => {
    const advice = (most: number) => betForCount(TRUE_COUNT_BETS, 4, FIVE, dollars(most));
    expect([40, 39, 6, 5, 3].map(advice)).toEqual([40, 39, 6, 5, 5].map(dollars));
  });
});

describe('the bet table for a set of rules', () => {
  /** What it says to bet at each count, in smallest bets. */
  const bets = (rules: Rules, from: number, to: number) => {
    const table = betTableFor(rules);
    const counts = Array.from({ length: to - from + 1 }, (_, at) => from + at);
    return [table.by, ...counts.map((count) => betForCount(table, count, 1))].join(' ');
  };

  test('goes by the running count with one deck, and by the true count with more', () => {
    for (const town of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
      expect(bets({ ...town, decks: 1 }, 0, 4)).toBe('running 1 2 3 4 4');
      for (const decks of [2, 4, 6] as const) {
        expect(bets({ ...town, decks }, 1, 5)).toBe('true 1 2 4 8 8');
      }
    }
  });

  test('has the same bets at 6 to 5, for a count that makes up for it', () => {
    const at = (decks: Rules['decks']): Rules => ({ ...RENO, decks, blackjackPays: '6-to-5' });
    expect(bets(at(1), 2, 6)).toBe('running 1 2 3 4 4');
    for (const decks of [2, 4, 6] as const) expect(bets(at(decks), 4, 8)).toBe('true 1 2 4 8 8');
    // However low the count is, there's always a bet.
    expect(bets(at(2), -9, -9)).toBe('true 1');
  });
});

describe('the best bet at a table', () => {
  // Reno's smallest bet is $25. The player is in the middle, beside others with other money.
  const table = (inShoe: number, cash = 5000) =>
    between(RENO, { smallestBet: 25, inShoe, cash: [25, 60, cash] });

  test('goes by the count that the bet table is for', () => {
    // Two decks left, so +6 is a true count of +3.
    expect(bestBet(table(104), 2, 6, TRUE_COUNT_BETS)).toBe(dollars(100));
    expect(bestBet(table(104), 2, 6, RUNNING_COUNT_BETS)).toBe(dollars(100));
    expect(bestBet(table(104), 2, 1, TRUE_COUNT_BETS)).toBe(dollars(25));
    expect(bestBet(table(104), 2, 1, RUNNING_COUNT_BETS)).toBe(dollars(50));
  });

  test('is never more than that seat has, chips it has already bet included', () => {
    expect(bestBet(table(104, 130), 2, 20, TRUE_COUNT_BETS)).toBe(dollars(130));
    const placed = placeBet(table(104, 130), 2, 50);
    expect(bestBet(placed, 2, 20, TRUE_COUNT_BETS)).toBe(dollars(130));
  });

  test('is the smallest when a shuffle is due, whatever the old shoe came to', () => {
    const due = callShuffle(table(104));
    expect(bestBet(due, 2, 20, TRUE_COUNT_BETS)).toBe(dollars(25));
    expect(bestBet(due, 2, 20, RUNNING_COUNT_BETS)).toBe(dollars(25));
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
