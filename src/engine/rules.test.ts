import { expect, test } from 'vitest';
import { DEALT_BEFORE_SHUFFLE, HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from './rules.ts';

test('each town plays by the rules in the game design', () => {
  const row = (rules: Rules) => [
    rules.decks,
    rules.dealerHitsSoft17 ? 'hits' : 'stands',
    rules.doubleOn,
    rules.doubleAfterSplit ? 'yes' : 'no',
    rules.blackjackPays,
  ];
  expect([HOT_SPRINGS, RENO, LAS_VEGAS].map(row)).toEqual([
    [1, 'hits', 'any-two-cards', 'yes', '3-to-2'],
    [2, 'hits', '10-or-11', 'no', '3-to-2'],
    [4, 'stands', 'any-two-cards', 'yes', '3-to-2'],
  ]);
});

test('a bit over half of one deck is dealt, 65% of two and 75% of four or six', () => {
  expect(DEALT_BEFORE_SHUFFLE).toEqual({ 1: 0.55, 2: 0.65, 4: 0.75, 6: 0.75 });
  expect([HOT_SPRINGS, RENO, LAS_VEGAS].map((rules) => rules.dealtBeforeShuffle)).toEqual([
    0.55, 0.65, 0.75,
  ]);
});
