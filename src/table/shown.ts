import type { Card } from '../engine/card.ts';
import type { Result, TableEvent } from '../engine/events.ts';
import type { TableView } from '../engine/look.ts';
import type { Cents } from '../engine/money.ts';
import { SEATS } from '../engine/table.ts';

export interface ShownCard {
  /** Stays with the card until it's cleared away, so that the drawing can follow it around. */
  key: number;
  /** Null while it's face down. The table never says what it is, so the screen can't either. */
  card: Card | null;
}

export interface ShownHand {
  key: number;
  cards: ShownCard[];
  bet: Cents;
  doubled: boolean;
  /** Stood, or passed by. An ace then counts one way only. */
  finished: boolean;
  result: Result | null;
  /** What it won or lost, once it has a result. */
  net: Cents;
}

export interface ShownSeat {
  cash: Cents;
  hands: ShownHand[];
  /** Chips on the insurance line. 0 when there are none. */
  insurance: Cents;
}

/**
 * What's on the screen. The table is always ahead of it, so this is worked out from the events
 * that have been shown so far, one at a time.
 */
export interface Shown {
  seats: (ShownSeat | null)[];
  dealer: ShownCard[];
  /** The hand that has to decide something. */
  turn: { seat: number; hand: number } | null;
  /** Whether what it has to decide is insurance. */
  insuring: boolean;
  discards: number;
  cardsLeft: number;
  cutCardOut: boolean;
  nextKey: number;
}

/** An empty table, before the first shuffle. */
export function nothingShown(): Shown {
  return {
    seats: Array.from({ length: SEATS }, () => null),
    dealer: [],
    turn: null,
    insuring: false,
    discards: 0,
    cardsLeft: 0,
    cutCardOut: false,
    nextKey: 1,
  };
}

/** The screen for a table that's already in progress, as after loading a saved game. */
export function shownFrom(view: TableView): Shown {
  const shown = nothingShown();
  const card = (card: Card | null): ShownCard => ({ key: shown.nextKey++, card });
  shown.seats = view.seats.map(
    (seat, index) =>
      seat && {
        cash: seat.cash,
        insurance: seat.insurance ?? 0,
        hands: seat.hands.map((hand, place) => ({
          key: shown.nextKey++,
          cards: hand.cards.map(card),
          bet: hand.bet,
          doubled: hand.doubled,
          finished: hand.finished,
          result: hand.result,
          // The table doesn't keep this, and it's only on the screen for a moment.
          net: 0,
          ...(view.turn?.seat === index && view.turn.hand === place && { finished: false }),
        })),
      },
  );
  shown.dealer = view.dealer.cards.map(card);
  if (view.dealer.faceDown) shown.dealer.push(card(null));
  shown.turn = view.turn && { ...view.turn };
  shown.insuring = view.waitingFor === 'insurance';
  shown.discards = view.discards;
  shown.cardsLeft = view.cardsLeft;
  shown.cutCardOut = view.shuffleDue && view.cardsBeforeCut === 0 && view.cardsLeft > 0;
  return shown;
}

/** Brings the screen up to date with one more event. Give it every event, in order. */
export function show(shown: Shown, event: TableEvent): void {
  switch (event.type) {
    case 'shuffled':
      shown.cardsLeft = event.cards;
      shown.discards = 0;
      shown.cutCardOut = false;
      break;
    case 'burned':
      shown.cardsLeft -= 1;
      shown.discards += 1;
      break;
    case 'cut-card-out':
      shown.cutCardOut = true;
      break;
    case 'seat-filled':
      shown.seats[event.seat] = { cash: event.cash, hands: [], insurance: 0 };
      break;
    case 'seat-emptied':
      shown.seats[event.seat] = null;
      break;
    case 'cash-changed':
      shown.seats[event.seat]!.cash = event.cash;
      break;
    case 'bet-placed': {
      const seat = shown.seats[event.seat]!;
      seat.cash = event.cash;
      // A bet that's changed is the same bet, with chips added or taken away.
      const hand = seat.hands[0] ?? newHand(shown, event.bet);
      seat.hands = event.bet > 0 ? [{ ...hand, bet: event.bet }] : [];
      break;
    }
    case 'card-dealt':
      shown.cardsLeft -= 1;
      handAt(shown, event).cards.push({ key: shown.nextKey++, card: event.card });
      break;
    case 'dealer-dealt':
      shown.cardsLeft -= 1;
      shown.dealer.push({ key: shown.nextKey++, card: event.card });
      break;
    case 'dealer-dealt-face-down':
      shown.cardsLeft -= 1;
      shown.dealer.push({ key: shown.nextKey++, card: null });
      break;
    case 'insurance-offered':
      shown.turn = { seat: event.seat, hand: 0 };
      shown.insuring = true;
      break;
    case 'insurance-answered': {
      const seat = shown.seats[event.seat]!;
      seat.insurance = event.insurance;
      seat.cash = event.cash;
      endTurn(shown);
      break;
    }
    case 'insurance-settled': {
      const seat = shown.seats[event.seat]!;
      seat.insurance = 0;
      seat.cash = event.cash;
      break;
    }
    case 'turn-started':
      if (shown.turn) handAt(shown, shown.turn).finished = true;
      shown.turn = { seat: event.seat, hand: event.hand };
      break;
    case 'played': {
      const seat = shown.seats[event.seat]!;
      const hand = handAt(shown, event);
      seat.cash = event.cash;
      hand.bet = event.bet;
      if (event.play === 'stand') hand.finished = true;
      if (event.play === 'double') hand.doubled = true;
      if (event.play === 'split') {
        const second = newHand(shown, event.bet);
        second.cards.push(hand.cards.pop()!);
        seat.hands.splice(event.hand + 1, 0, second);
      }
      break;
    }
    case 'dealer-turned-over': {
      endTurn(shown);
      shown.dealer.find(({ card }) => card === null)!.card = event.card;
      break;
    }
    case 'settled': {
      const hand = handAt(shown, event);
      hand.finished = true;
      hand.result = event.result;
      hand.net = event.net;
      shown.seats[event.seat]!.cash = event.cash;
      break;
    }
    case 'round-over':
      endTurn(shown);
      shown.dealer = [];
      for (const seat of shown.seats) if (seat) seat.hands = [];
      shown.discards = event.discards;
      break;
    case 'round-started':
    case 'dealer-checked':
    case 'shuffle-called':
      break;
  }
}

function endTurn(shown: Shown): void {
  shown.turn = null;
  shown.insuring = false;
}

function newHand(shown: Shown, bet: Cents): ShownHand {
  const key = shown.nextKey++;
  return { key, cards: [], bet, doubled: false, finished: false, result: null, net: 0 };
}

function handAt(shown: Shown, { seat, hand }: { seat: number; hand: number }): ShownHand {
  return shown.seats[seat]!.hands[hand]!;
}
