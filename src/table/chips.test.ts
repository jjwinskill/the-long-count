import { expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { chipsFor } from './chips.ts';

test('a pile of chips is worth exactly what was bet or won', () => {
  const amounts = [
    ...Array.from({ length: 400 }, (_, index) => dollars(index + 1)),
    // Blackjacks at 3 to 2 and 6 to 5, insurance on odd bets, and the last casino.
    ...[7.5, 37.5, 1.2, 2.5, 0.5, 187.5].map(dollars),
    ...[10_000, 12_345, 80_000, 250_000, 1_000_000].map(dollars),
  ];
  const wrong = amounts.filter((amount) => {
    const worth = chipsFor(amount).reduce<number>((sum, chip) => sum + chip, 0);
    return worth !== amount;
  });
  expect(wrong).toEqual([]);
});
