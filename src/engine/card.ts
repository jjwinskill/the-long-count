/** Every rank, as printed on the card, lowest first. The one list of ranks in the project. */
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'] as const;
export type Rank = (typeof RANKS)[number];

export const SUITS = ['♠', '♥', '♦', '♣'] as const;
export type Suit = (typeof SUITS)[number];

export interface Card {
  readonly rank: Rank;
  readonly suit: Suit;
}

const POINTS: Readonly<Record<Rank, number>> = {
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
  '8': 8,
  '9': 9,
  '10': 10,
  J: 10,
  Q: 10,
  K: 10,
  A: 11,
};

/** What a card is worth at blackjack. An ace is 11 here, and `total` counts it as 1 when it has to. */
export function points(card: Card): number {
  return POINTS[card.rank];
}

const DECK: readonly Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));

/** Every card in this many decks, in order. Shuffle them before play. */
export function decksOf(decks: number): Card[] {
  return Array.from({ length: decks }, () => DECK).flat();
}
