import { expect, test } from 'vitest';
import { findLevel } from '../../progress/levels.ts';
import { betLines } from './bet-lines.ts';

test('a bet table is shown with the bets that the level goes by, in its own money, and which count it goes by', () => {
  expect(betLines(findLevel(5))).toEqual([
    { count: '0 or lower', bet: '$5' },
    { count: '+1', bet: '$10' },
    { count: '+2', bet: '$15' },
    { count: '+3 or higher', bet: '$20' },
  ]);
  expect(betLines(findLevel(6)).map(({ count, bet }) => `${count} ${bet}`)).toEqual([
    'True +1 or lower $25',
    'True +2 $50',
    'True +3 $100',
    'True +4 or higher $200',
  ]);
  const steps = [
    { from: -Infinity, bets: 1 },
    { from: 2, bets: 5 },
    { from: 5, bets: 8 },
  ];
  const gaps = { betTable: { by: 'true', steps }, smallestBet: 200, money: 'matchsticks' } as const;
  expect(betLines(gaps)).toEqual([
    { count: 'True +1 or lower', bet: '2' },
    { count: 'True +2 to +4', bet: '10' },
    { count: 'True +5 or higher', bet: '16' },
  ]);
});
