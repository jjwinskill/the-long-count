import { describe, expect, test } from 'vitest';
import { decksOf, points, RANKS } from './card.ts';

describe('decks', () => {
  test('one deck is 52 different cards, four of each rank', () => {
    const deck = decksOf(1);
    expect(new Set(deck.map(({ rank, suit }) => rank + suit)).size).toBe(52);
    expect(RANKS.map((rank) => deck.filter((card) => card.rank === rank).length)).toEqual(
      RANKS.map(() => 4),
    );
  });

  test('six decks hold every card six times', () => {
    const cards = decksOf(6).map(({ rank, suit }) => rank + suit);
    expect(cards).toHaveLength(312);
    expect(cards.filter((card) => card === 'A♠')).toHaveLength(6);
    expect(cards.filter((card) => card === '10♦')).toHaveLength(6);
  });
});

test('number cards are worth their number, face cards 10, and an ace 11', () => {
  expect(RANKS.map((rank) => points({ rank, suit: '♣' }))).toEqual([
    2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11,
  ]);
});
