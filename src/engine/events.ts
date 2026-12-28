import type { Card } from './card.ts';
import type { Cents } from './money.ts';

export type Play = 'hit' | 'stand' | 'double' | 'split';

/** Blackjack here means one that beats the dealer. Two blackjacks are a push. */
export type Result = 'blackjack' | 'win' | 'push' | 'lose' | 'bust';

/**
 * Everything that happens at the table, in the order it happens. The drawing, the counting and the
 * replays follow these and nothing else.
 *
 * - An event has a `card` exactly when it shows the players a card for the first time. So the cards
 *   to count are the `card` of every event that has one.
 * - `cash` is what the seat has in front of it afterward, not counting chips that are bet.
 * - `hand` is the hand's place at its seat, in the order they're played. A split puts the new hand
 *   right after the old one, so the hands behind it move up by one.
 */
export type TableEvent =
  /**
   * `faceUp` is the cards that are still out on the table, and so not in the new shoe. A new count
   * starts from those. It's empty except when the cards ran out in the middle of a round.
   * `cutAfter` is how many cards come before the cut card, or 0 when there isn't one.
   */
  | { type: 'shuffled'; cards: number; cutAfter: number; faceUp: Card[] }
  /** The first card after a shuffle, put away without being shown. */
  | { type: 'burned' }
  | { type: 'cut-card-out' }
  | { type: 'shuffle-called' }
  | { type: 'seat-filled'; seat: number; cash: Cents }
  | { type: 'seat-emptied'; seat: number; cash: Cents }
  | { type: 'cash-changed'; seat: number; change: Cents; cash: Cents }
  /** `bet` is the whole bet. 0 means it was taken back. */
  | { type: 'bet-placed'; seat: number; bet: Cents; cash: Cents }
  | { type: 'round-started' }
  | { type: 'card-dealt'; seat: number; hand: number; card: Card }
  | { type: 'dealer-dealt'; card: Card }
  | { type: 'dealer-dealt-face-down' }
  | { type: 'insurance-offered'; seat: number }
  /** `insurance` is what it cost. 0 means it was turned down. */
  | { type: 'insurance-answered'; seat: number; insurance: Cents; cash: Cents }
  /** The dealer looks under an ace or a ten for blackjack. If it's there, it's turned over next. */
  | { type: 'dealer-checked' }
  /** `net` is what the seat gained, or lost if it's below 0. */
  | { type: 'insurance-settled'; seat: number; net: Cents; cash: Cents }
  | { type: 'turn-started'; seat: number; hand: number }
  /** `bet` is the bet on the hand after the play. After a split, both hands have it. */
  | { type: 'played'; seat: number; hand: number; play: Play; bet: Cents; cash: Cents }
  | { type: 'dealer-turned-over'; card: Card }
  /** `net` is what the seat gained on this hand, or lost if it's below 0. */
  | { type: 'settled'; seat: number; hand: number; result: Result; net: Cents; cash: Cents }
  /** The cards go to the discard tray, which now holds this many. */
  | { type: 'round-over'; discards: number };

export type Watch = (event: TableEvent) => void;
