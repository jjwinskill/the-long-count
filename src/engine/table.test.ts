import { describe, expect, test } from 'vitest';
import { decksOf } from './card.ts';
import { dollars } from './money.ts';
import { HOT_SPRINGS, LAS_VEGAS } from './rules.ts';
import { cardsToShuffle, openTable } from './table.ts';

test('a new table has five empty seats and needs a shoe', () => {
  const table = openTable(HOT_SPRINGS, dollars(5));
  expect(table.seats).toEqual([null, null, null, null, null]);
  expect(table.waitingFor).toBe('shuffle');
  expect(table.smallestBet).toBe(500);
  expect(table.shoe).toEqual([]);
});

describe('the cards to shuffle', () => {
  test('are all of them between rounds', () => {
    const table = { ...openTable(LAS_VEGAS, dollars(5)), shoe: decksOf(4), discards: 90 };
    expect(cardsToShuffle(table)).toEqual(decksOf(4));
  });

  test('are the discard tray in the middle of a round', () => {
    const table = { ...openTable(HOT_SPRINGS, dollars(5)), shoe: decksOf(1), discards: 40 };
    expect(cardsToShuffle({ ...table, step: 'play' })).toEqual(decksOf(1).slice(0, 40));
  });

  test('are new decks when every card is out on the table', () => {
    const table = openTable(HOT_SPRINGS, dollars(5));
    expect(cardsToShuffle({ ...table, step: 'play' })).toEqual(decksOf(1));
  });
});
