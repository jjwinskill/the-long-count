import { describe, expect, test } from 'vitest';
import { decksOf } from '../engine/card.ts';
import { hiLoValue, runningCount } from './hi-lo.ts';

describe('Hi-Lo card values', () => {
  test('2 to 6 are worth +1', () => {
    expect((['2', '3', '4', '5', '6'] as const).map(hiLoValue)).toEqual([1, 1, 1, 1, 1]);
  });

  test('7 to 9 are worth 0', () => {
    expect((['7', '8', '9'] as const).map(hiLoValue)).toEqual([0, 0, 0]);
  });

  test('tens, face cards and aces are worth -1', () => {
    expect((['10', 'J', 'Q', 'K', 'A'] as const).map(hiLoValue)).toEqual([-1, -1, -1, -1, -1]);
  });
});

describe('running count', () => {
  test('starts at 0 before any card is seen', () => {
    expect(runningCount([])).toBe(0);
  });

  test('adds up every card seen', () => {
    expect(runningCount(['5', '6', 'K', '8', '2'])).toBe(2);
  });

  test('goes below 0 when high cards come out first', () => {
    expect(runningCount(['K', 'A', '9', 'Q', '3'])).toBe(-2);
  });

  test('ends at 0 after a whole deck', () => {
    expect(runningCount(decksOf(1).map(({ rank }) => rank))).toBe(0);
  });
});
