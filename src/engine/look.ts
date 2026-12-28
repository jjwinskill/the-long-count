import type { Card } from './card.ts';
import type { Hand, Seat, Table } from './table.ts';

/** Everything a player at the table can see, and nothing they can't. */
export interface TableView extends Pick<
  Table,
  'rules' | 'smallestBet' | 'step' | 'waitingFor' | 'turn' | 'discards' | 'shuffleDue'
> {
  /** How many cards are left in the shoe. */
  cardsLeft: number;
  /** How many of those come before the cut card. 0 once it's out. */
  cardsBeforeCut: number;
  seats: (Seat | null)[];
  dealer: {
    cards: Card[];
    /** Whether a card is lying face down. Which one it is stays with the table. */
    faceDown: boolean;
  };
}

/** A copy of what the players can see. It stays as it is while the table plays on. */
export function look(table: Table): TableView {
  const { rules, smallestBet, step, waitingFor, turn, discards, shuffleDue, dealer } = table;
  return {
    rules,
    smallestBet,
    step,
    waitingFor,
    turn: turn && { ...turn },
    discards,
    shuffleDue,
    cardsLeft: table.shoe.length - table.next,
    cardsBeforeCut: Math.max(0, table.cutAt - table.next),
    seats: table.seats.map((seat) => seat && { ...seat, hands: seat.hands.map(copyHand) }),
    dealer: { cards: [...dealer.cards], faceDown: dealer.faceDown !== null },
  };
}

function copyHand(hand: Hand): Hand {
  return { ...hand, cards: [...hand.cards] };
}
