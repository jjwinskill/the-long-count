import { describe, expect, test } from 'vitest';
import { isSoft, total } from './hand.ts';
import { cards } from './testing/stacked.ts';

describe('totals', () => {
  test('an ace is 11 while that fits', () => {
    expect(['A 6', 'A K', 'A 2 8'].map((hand) => total(cards(hand)))).toEqual([17, 21, 21]);
  });

  test('an ace drops to 1 when 11 would bust', () => {
    expect(['A 6 10', 'A 5 6', 'K Q A'].map((hand) => total(cards(hand)))).toEqual([17, 12, 21]);
  });

  test('only one of several aces can be 11', () => {
    expect(['A A', 'A A 9', 'A A A K'].map((hand) => total(cards(hand)))).toEqual([12, 21, 13]);
  });

  test('a bust hand counts in full', () => {
    expect(['10 6 K', 'K Q 5 A'].map((hand) => total(cards(hand)))).toEqual([26, 26]);
  });
});

describe('soft hands', () => {
  test('a hand is soft while its ace counts as 11', () => {
    expect(['A 6', 'A A', 'A K', 'A 2 4'].map((hand) => isSoft(cards(hand)))).toEqual([
      true,
      true,
      true,
      true,
    ]);
  });

  test('a hand is hard without an ace, or once its ace counts as 1', () => {
    expect(['10 7', '5 6', 'A 6 10', 'A 5 6'].map((hand) => isSoft(cards(hand)))).toEqual([
      false,
      false,
      false,
      false,
    ]);
  });
});
