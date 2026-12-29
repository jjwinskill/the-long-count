import { expect, test } from 'vitest';
import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS } from '../counting/bets.ts';
import { between, callShuffle } from '../counting/testing/decision.ts';
import { RENO } from '../engine/rules.ts';
import { countForBets } from './note.ts';

test('a bet goes by the kind of count that its bet table uses, and by 0 before a shuffle', () => {
  const table = () => between(RENO, { smallestBet: 25, inShoe: 78, cash: [500] });
  // A deck and a half is left, and 6 divided by that is 4.
  expect(countForBets(table(), 6, TRUE_COUNT_BETS)).toBe(4);
  expect(countForBets(table(), 6, RUNNING_COUNT_BETS)).toBe(6);
  expect(countForBets(callShuffle(table()), 6, TRUE_COUNT_BETS)).toBe(0);
  expect(countForBets(callShuffle(table()), 6, RUNNING_COUNT_BETS)).toBe(0);
});
