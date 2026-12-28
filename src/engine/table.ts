import { decksOf, type Card } from './card.ts';
import type { Result } from './events.ts';
import type { Cents } from './money.ts';
import type { Rules } from './rules.ts';

/** Seat 0 acts first. It's on the dealer's left, so on the right as the players see the table. */
export const SEATS = 5;

export const MOST_HANDS = 4;

export interface Hand {
  cards: Card[];
  bet: Cents;
  doubled: boolean;
  /** A card is on its way: after a hit, a double or a split. */
  cardOwed: boolean;
  /** No more cards for this hand. */
  finished: boolean;
  /** Set once the hand has been paid or lost. */
  result: Result | null;
}

export interface Seat {
  /** Not counting chips that are bet. */
  cash: Cents;
  /** Empty when this seat has no bet. */
  hands: Hand[];
  /** Null until this seat has answered. 0 when it said no, or once it's settled. */
  insurance: Cents | null;
}

/** What the table needs before it can go on. */
export type WaitingFor = 'shuffle' | 'bets' | 'insurance' | 'play';

/**
 * A whole game in progress. It's plain data, so saving it is `JSON.stringify` and loading it is
 * `JSON.parse`. Only `act` changes it.
 *
 * It holds two secrets: the order of the `shoe`, and the dealer's `faceDown` card. Show players
 * what `look` returns, never this.
 */
export interface Table {
  readonly rules: Rules;
  readonly smallestBet: Cents;
  shoe: readonly Card[];
  /** Where the next card is in the shoe. */
  next: number;
  /** Where the cut card is in the shoe, or 0 when there isn't one. */
  cutAt: number;
  /** How many cards are in the discard tray, the burn card included. */
  discards: number;
  /** The dealer shuffles before the next round. */
  shuffleDue: boolean;
  step: 'bets' | 'dealing' | 'insurance' | 'play' | 'dealer';
  waitingFor: WaitingFor;
  /** Whose turn it is, for insurance and for plays. */
  turn: { seat: number; hand: number } | null;
  seats: (Seat | null)[];
  dealer: {
    /** The cards everyone can see. */
    cards: Card[];
    faceDown: Card | null;
  };
  /** What the house has won from the players since the table opened. Below 0 when it's losing. */
  house: Cents;
}

/** A table with empty seats. Its first need is a shuffled shoe. */
export function openTable(rules: Rules, smallestBet: Cents): Table {
  return {
    rules,
    smallestBet,
    shoe: [],
    next: 0,
    cutAt: 0,
    discards: 0,
    shuffleDue: true,
    step: 'bets',
    waitingFor: 'shuffle',
    turn: null,
    seats: Array.from({ length: SEATS }, () => null),
    dealer: { cards: [], faceDown: null },
    house: 0,
  };
}

/** Made once, because the simulator shuffles after every hand and this takes longer than that. */
const WHOLE_SHOES: Readonly<Record<Rules['decks'], readonly Card[]>> = {
  1: decksOf(1),
  2: decksOf(2),
  4: decksOf(4),
  6: decksOf(6),
};

/**
 * The cards to shuffle whenever the table is waiting for that. Usually it's all of them. If the
 * shoe runs out in the middle of a round, it's the discard tray, as at a real table.
 */
export function cardsToShuffle(table: Table): readonly Card[] {
  const { shoe, discards, rules } = table;
  // The cards from earlier rounds are the first ones in the shoe. If even those are used up, the
  // dealer opens new decks.
  if (table.step !== 'bets' && discards > 0) return shoe.slice(0, discards);
  return WHOLE_SHOES[rules.decks];
}
