import { expect, test } from 'vitest';
import { findLevel } from '../../progress/levels.ts';
import { betLines } from './bet-lines.ts';

test('a bet table is shown with the bets that the level goes by, in its own money', () => {
  expect(betLines(findLevel(5))).toEqual([
    { count: '0 or lower', bet: '$5' },
    { count: '+1', bet: '$10' },
    { count: '+2', bet: '$15' },
    { count: '+3 or higher', bet: '$20' },
  ]);
  expect(betLines(findLevel(6)).map(({ count, bet }) => `${count} ${bet}`)).toEqual([
    '+1 or lower $25',
    '+2 $50',
    '+3 $100',
    '+4 or higher $200',
  ]);
  const steps = [
    { from: -Infinity, bets: 1 },
    { from: 2, bets: 5 },
    { from: 5, bets: 8 },
  ];
  const gaps = { betTable: { by: 'true', steps }, smallestBet: 200, money: 'matchsticks' } as const;
  expect(betLines(gaps)).toEqual([
    { count: '+1 or lower', bet: '2' },
    { count: '+2 to +4', bet: '10' },
    { count: '+5 or higher', bet: '16' },
  ]);
});
