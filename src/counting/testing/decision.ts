import { act } from '../../engine/act.ts';
import { RANKS, points, type Rank } from '../../engine/card.ts';
import { dollars } from '../../engine/money.ts';
import { openTable, type Hand, type Table } from '../../engine/table.ts';
import { cards } from '../../engine/testing/stacked.ts';
import type { Rules } from '../../engine/rules.ts';
import type { Square } from './published.ts';

export interface Decision {
  /** The player's cards, as in `'10 6'`. */
  hand: string;
  /** The dealer's card that shows. */
  dealer: string;
  /** The dealer's other card, which nobody may use for anything. A 7 if left out. */
  faceDown?: string;
  /** Seat 0 if left out. Any seats before it have rich players with other hands. */
  seat?: number;
  /** In dollars. The bet on each hand is $10. */
  cash?: number;
  /** How many hands the player has, after splits. This is the first of them. */
  hands?: number;
  /** Two decks if left out. */
  inShoe?: number;
  /** The same as `inShoe` if left out, as it is between rounds. */
  notInTray?: number;
  /** The player is asked about insurance instead of for a play. */
  insurance?: boolean;
}

/**
 * A table that's waiting for a player to decide something. It's put together by hand instead of
 * dealt, because the charts need thousands. `Game` deals real ones.
 */
export function decision(
  rules: Rules,
  {
    hand,
    dealer,
    faceDown = '7',
    seat = 0,
    cash = 1000,
    hands = 1,
    inShoe = 104,
    notInTray = inShoe,
    insurance = false,
  }: Decision,
): Table {
  const holding = (held: string): Hand => ({
    cards: cards(held),
    bet: dollars(10),
    doubled: false,
    cardOwed: false,
    finished: false,
    result: null,
  });
  const others = Array.from({ length: hands - 1 }, () => holding('10 8'));
  const table = openTable(rules, dollars(5));
  for (let before = 0; before < seat; before++) {
    table.seats[before] = { cash: dollars(1000), hands: [holding('10 9')], insurance: null };
  }
  table.seats[seat] = { cash: dollars(cash), hands: [holding(hand), ...others], insurance: null };
  table.dealer = { cards: cards(dealer), faceDown: cards(faceDown)[0]! };
  table.shoe = Array.from({ length: inShoe }, () => cards('8')[0]!);
  table.discards = rules.decks * 52 - notInTray;
  table.step = insurance ? 'insurance' : 'play';
  table.waitingFor = table.step;
  table.turn = { seat, hand: 0 };
  return table;
}

export interface Between {
  /** In dollars. */
  smallestBet: number;
  inShoe: number;
  /** What each player has, in dollars, from seat 0 on. */
  cash: number[];
}

/** A table that's waiting for bets, in the middle of a shoe. */
export function between(rules: Rules, { smallestBet, inShoe, cash }: Between): Table {
  const table = openTable(rules, dollars(smallestBet));
  table.shoe = Array.from({ length: inShoe }, () => cards('8')[0]!);
  table.discards = rules.decks * 52 - inShoe;
  table.shuffleDue = false;
  table.waitingFor = 'bets';
  cash.forEach((amount, seat) => {
    table.seats[seat] = { cash: dollars(amount), hands: [], insurance: null };
  });
  return table;
}

/** Puts a bet down for real, in dollars. */
export function placeBet(table: Table, seat: number, bet: number): Table {
  act(table, { type: 'bet', seat, bet: dollars(bet) });
  return table;
}

/** Has the dealer shuffle before the next round, for real. */
export function callShuffle(table: Table): Table {
  act(table, { type: 'call-shuffle' });
  return table;
}

/** Every way to make each square's hand with two cards, except that a hard 4 is only ever 2-2. */
export function twoCardHands({ kind, value }: Pick<Square, 'kind' | 'value'>): string[] {
  const hands: string[] = [];
  for (const first of RANKS) {
    for (const second of RANKS) {
      const [a, b] = [worth(first), worth(second)];
      const isPair = a === b && kindsOfPair.includes(a);
      const ace = a === 11 || b === 11;
      const matches =
        kind === 'pair'
          ? isPair && a === value
          : !isPair && a + b === value && ace === (kind === 'soft');
      if (matches) hands.push(`${first} ${second}`);
    }
  }
  return hands;
}

/** Every way to make a hard or a soft total with three cards, whatever order they came in. */
export function threeCardHands({ kind, value }: Pick<Square, 'kind' | 'value'>): string[] {
  const ranks: Rank[] = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10'];
  const hands: string[] = [];
  ranks.forEach((first, a) => {
    ranks.slice(a).forEach((second, b) => {
      for (const third of ranks.slice(a + b)) {
        const held = [first, second, third];
        const low = held.reduce((sum, rank) => sum + (rank === 'A' ? 1 : worth(rank)), 0);
        const soft = first === 'A' && low <= 11;
        if (kind === (soft ? 'soft' : 'hard') && value === (soft ? low + 10 : low)) {
          hands.push(held.join(' '));
        }
      }
    });
  });
  return hands;
}

/** The pairs with a row of their own. Fives and tens are played as 10 and 20. */
const kindsOfPair = [2, 3, 4, 6, 7, 8, 9, 11];

function worth(rank: Rank): number {
  return points({ rank, suit: '♠' });
}

/** The dealer's card, from what it's worth. */
export function dealerCard(value: number): string {
  return value === 11 ? 'A' : String(value);
}
