import { points, type Card } from './card.ts';
import { total } from './hand.ts';
import { insuranceCost, isAmount, isWholeDollars, type Cents } from './money.ts';
import { cardsToShuffle, MOST_HANDS, type Hand, type Seat, type Table } from './table.ts';
import type { Play } from './events.ts';

export type Action =
  /** Hands the table its shoe, in the order it will be dealt. `cardsToShuffle` says which cards. */
  | { type: 'shuffle'; shoe: readonly Card[] }
  /** Tells the dealer to shuffle before the next round, whatever is left in the shoe. */
  | { type: 'call-shuffle' }
  | { type: 'sit'; seat: number; cash: Cents }
  | { type: 'leave'; seat: number }
  /** Money that comes to a seat, or leaves it if it's below 0, for any reason besides a bet. */
  | { type: 'change-cash'; seat: number; change: Cents }
  /** Replaces the seat's bet for the next round. 0 takes it back. */
  | { type: 'bet'; seat: number; bet: Cents }
  | { type: 'deal' }
  | { type: 'insure'; seat: number; take: boolean }
  | { type: Play; seat: number };

/** Why an action was refused. The screens turn these into words. */
export type Refusal =
  | 'round-in-progress'
  | 'no-shuffle-due'
  | 'wrong-number-of-cards'
  | 'no-such-seat'
  | 'seat-taken'
  | 'seat-empty'
  | 'not-an-amount'
  | 'not-whole-dollars'
  | 'below-smallest-bet'
  | 'not-enough-cash'
  | 'shuffle-first'
  | 'no-bets'
  | 'not-now'
  | 'not-your-turn'
  | 'only-on-two-cards'
  | 'not-after-a-split'
  | 'only-on-10-or-11'
  | 'not-a-pair'
  | 'no-more-splits';

/** Why the rules forbid this action right now, or null when they allow it. Changes nothing. */
export function whyNot(table: Table, action: Action): Refusal | null {
  switch (action.type) {
    case 'shuffle':
      if (table.waitingFor !== 'shuffle') return 'no-shuffle-due';
      return action.shoe.length === cardsToShuffle(table).length ? null : 'wrong-number-of-cards';
    case 'call-shuffle':
      return null;
    case 'sit':
      if (table.step !== 'bets') return 'round-in-progress';
      if (table.seats[action.seat] === undefined) return 'no-such-seat';
      if (table.seats[action.seat] !== null) return 'seat-taken';
      return isAmount(action.cash) ? null : 'not-an-amount';
    case 'leave':
      if (table.step !== 'bets') return 'round-in-progress';
      return table.seats[action.seat] ? null : 'seat-empty';
    case 'change-cash': {
      const seat = table.seats[action.seat];
      if (!seat) return 'seat-empty';
      if (!isAmount(Math.abs(action.change))) return 'not-an-amount';
      return seat.cash + action.change >= 0 ? null : 'not-enough-cash';
    }
    case 'bet':
      return whyNotBet(table, action.seat, action.bet);
    case 'deal':
      if (table.step !== 'bets') return 'round-in-progress';
      if (table.shuffleDue) return 'shuffle-first';
      return table.seats.some((seat) => seat && seat.hands.length > 0) ? null : 'no-bets';
    case 'insure': {
      if (table.waitingFor !== 'insurance') return 'not-now';
      if (action.seat !== table.turn!.seat) return 'not-your-turn';
      const { seat, hand } = whoseTurn(table);
      return !action.take || seat.cash >= insuranceCost(hand.bet) ? null : 'not-enough-cash';
    }
    default:
      return whyNotPlay(table, action.seat, action.type);
  }
}

function whyNotBet(table: Table, index: number, bet: Cents): Refusal | null {
  if (table.step !== 'bets') return 'round-in-progress';
  const seat = table.seats[index];
  if (!seat) return 'seat-empty';
  if (!isAmount(bet)) return 'not-an-amount';
  if (!isWholeDollars(bet)) return 'not-whole-dollars';
  if (bet > 0 && bet < table.smallestBet) return 'below-smallest-bet';
  return bet <= seat.cash + (seat.hands[0]?.bet ?? 0) ? null : 'not-enough-cash';
}

function whyNotPlay(table: Table, index: number, play: Play): Refusal | null {
  if (table.waitingFor !== 'play') return 'not-now';
  if (index !== table.turn!.seat) return 'not-your-turn';
  if (play === 'hit' || play === 'stand') return null;

  const { seat, hand } = whoseTurn(table);
  if (hand.cards.length !== 2) return 'only-on-two-cards';
  if (play === 'double') {
    if (seat.hands.length > 1 && !table.rules.doubleAfterSplit) return 'not-after-a-split';
    if (table.rules.doubleOn === '10-or-11') {
      // A soft hand of two cards is at least 12, so this leaves only hard ones.
      const sum = total(hand.cards);
      if (sum !== 10 && sum !== 11) return 'only-on-10-or-11';
    }
  } else {
    // By worth, so a king and a ten are a pair.
    if (points(hand.cards[0]!) !== points(hand.cards[1]!)) return 'not-a-pair';
    if (seat.hands.length === MOST_HANDS) return 'no-more-splits';
  }
  return seat.cash >= hand.bet ? null : 'not-enough-cash';
}

/** The seat and the hand that have to decide something. Only for when somebody does. */
export function whoseTurn(table: Table): { seat: Seat; hand: Hand } {
  const { seat: index, hand } = table.turn!;
  const seat = table.seats[index]!;
  return { seat, hand: seat.hands[hand]! };
}
