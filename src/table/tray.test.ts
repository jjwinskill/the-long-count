import { describe, expect, test } from 'vitest';
import { DESKTOP, PHONE } from './layout.ts';
import { pileHeight, placePile, TOP_CARD } from './tray.ts';

const DECKS = [1, 2, 4, 6] as const;

describe('the discard tray', () => {
  test('its height is true to the number of cards, for 1, 2, 4 and 6 decks', () => {
    for (const { tray } of [PHONE, DESKTOP]) {
      for (const decks of DECKS) {
        const height = (cards: number) => placePile(tray, decks, cards).height;
        expect(height(0)).toBe(0);
        for (let cards = 1; cards <= decks * 52; cards++) {
          // Twice the cards are twice as high, and so on, all the way up.
          expect(height(cards)).toBeCloseTo(height(1) * cards, 6);
        }
      }
    }
  });

  test('a deck is as thick as a real one: a quarter as high as a card is wide', () => {
    // 52 casino cards are about 15 to 16 millimeters high, and a card is 63 wide.
    expect(pileHeight(52, 63)).toBeGreaterThan(15);
    expect(pileHeight(52, 63)).toBeLessThan(16);
  });

  test('a full pile fits in the tray, and half a deck can be told apart on a phone', () => {
    for (const { tray } of [PHONE, DESKTOP]) {
      for (const decks of DECKS) {
        const { bottom, full, card } = placePile(tray, decks, 0);
        expect(bottom).toBeLessThanOrEqual(tray.y + tray.h);
        expect(bottom - full - card * TOP_CARD).toBeGreaterThanOrEqual(tray.y);
        expect(card).toBeLessThanOrEqual(tray.w);
        expect(placePile(tray, decks, 26).height).toBeGreaterThanOrEqual(5);
      }
    }
  });
});
