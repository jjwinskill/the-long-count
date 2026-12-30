import { expect, test } from 'vitest';
import { sixToFiveCosts } from './six-to-five.ts';

test('what 6 to 5 costs is between 1.35 and 1.4 bets in 100 hands, and less with more decks', () => {
  const costs = ([1, 2, 4, 6] as const).map(sixToFiveCosts);
  expect(costs).toEqual([...costs].sort((one, other) => other - one));
  expect(new Set(costs).size).toBe(4);
  expect(costs.every((cost) => cost > 1.35 && cost < 1.4)).toBe(true);
});
