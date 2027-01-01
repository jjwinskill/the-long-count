import type { Rules } from '../engine/rules.ts';
import type { Area } from './geometry.ts';

/**
 * How thick a deck is beside how wide a card is, so that the pile looks as it would on a real table,
 * whatever its size on the screen. Bicycle cards were measured at 14.9 to 15.2 millimeters, a page
 * about counting says 15.9, and a card is 63 wide. This is between the two:
 * docs/research/counting-math.md, "How thick a deck looks".
 */
const DECK_THICKNESS = 0.245;

/** How much of the tray's picture is the card on top, seen at a slant, beside its width. */
export const TOP_CARD = 0.3;

const CARDS_IN_A_DECK = 52;

/**
 * How wide the cards in the tray are drawn. As wide as fits, except that a full pile has to fit
 * too, so the tray for six decks is seen from a little farther away.
 */
export function trayCard({ w, h }: Pick<Area, 'w' | 'h'>, decks: Rules['decks']): number {
  const holder = decks * DECK_THICKNESS + TOP_CARD * 1.8;
  return Math.min(w * 0.84, (h * 0.96) / holder);
}

/** How high this many cards are, for cards of this width. Every card adds the same amount. */
export function pileHeight(cards: number, cardWidth: number): number {
  return (cards / CARDS_IN_A_DECK) * DECK_THICKNESS * cardWidth;
}

export interface TrayPlace {
  /** The middle of the pile, across. */
  x: number;
  /** Where the pile stands. */
  bottom: number;
  card: number;
  /** How high the pile is now, and with every card in it. */
  height: number;
  full: number;
}

/** Where the pile is in its part of the table, with this many cards in it. */
export function placePile({ x, y, w, h }: Area, decks: Rules['decks'], cards: number): TrayPlace {
  const card = trayCard({ w, h }, decks);
  return {
    x: x + w / 2,
    bottom: y + h * 0.97,
    card,
    height: pileHeight(cards, card),
    full: pileHeight(decks * CARDS_IN_A_DECK, card),
  };
}
