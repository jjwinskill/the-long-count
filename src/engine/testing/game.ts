import { act } from '../act.ts';
import { dollars } from '../money.ts';
import { openTable, SEATS, type Table } from '../table.ts';
import { ranksIn, stackedShoe } from './stacked.ts';
import type { Rank } from '../card.ts';
import type { Play, TableEvent } from '../events.ts';
import type { Rules } from '../rules.ts';
import type { Action, Refusal } from '../why-not.ts';

export interface Setup {
  /** Two ranks for each player, as in `['A K', '10 6']`. The first one sits in seat 0. */
  hands: string[];
  /** The dealer's card that shows, then the one that's face down. */
  dealer: string;
  /** Every card after that, in order. */
  next?: string;
  /** In dollars, one for each player. $10 each if left out. */
  bets?: number[];
  /** In dollars, before betting. $1,000 each if left out. */
  cash?: number;
}

/** A table played with a stacked shoe, which keeps every event. Money is in dollars. */
export class Game {
  readonly table: Table;
  readonly events: TableEvent[] = [];
  readonly #cash: number;

  constructor(rules: Rules, { hands, dealer, next = '', bets = [], cash = 1000 }: Setup) {
    this.#cash = cash;
    this.table = openTable(rules, dollars(5));
    const players = hands.map(ranksIn);
    const [shows, faceDown] = ranksIn(dealer);
    const order = [
      BURNED,
      ...players.map(([first]) => first),
      shows,
      ...players.map(([, second]) => second),
      faceDown,
      ...ranksIn(next),
    ].filter((rank) => rank !== undefined);
    if (order.length !== 1 + 2 * (players.length + 1) + ranksIn(next).length) {
      throw new Error('Every hand, and the dealer, needs exactly two cards.');
    }
    this.do({ type: 'shuffle', shoe: stackedShoe(rules.decks, order) });
    players.forEach((_, seat) => {
      this.do({ type: 'sit', seat, cash: dollars(cash) });
      this.do({ type: 'bet', seat, bet: dollars(bets[seat] ?? 10) });
    });
    this.do({ type: 'deal' });
  }

  /** Does something the rules must allow. */
  do(action: Action): this {
    const refusal = this.try(action);
    if (refusal) throw new Error(`${action.type} was refused: ${refusal}`);
    return this;
  }

  /**
   * Does something the rules may refuse, and says why they did. A refusal must leave the table and
   * the events exactly as they were, so this says so if it didn't.
   */
  try(action: Action): Refusal | 'refused, but changed something' | null {
    const before = JSON.stringify([this.table, this.events]);
    const refusal = act(this.table, action, this.events);
    if (!refusal || JSON.stringify([this.table, this.events]) === before) return refusal;
    return 'refused, but changed something';
  }

  /** Plays for whoever's turn it is, as in `play('split', 'stand', 'stand')`. */
  play(...plays: Play[]): this {
    for (const type of plays) this.do({ type, seat: this.table.turn?.seat ?? SEATS });
    return this;
  }

  /** Answers for whoever is asked about insurance. */
  insure(...answers: boolean[]): this {
    for (const take of answers) {
      this.do({ type: 'insure', seat: this.table.turn?.seat ?? SEATS, take });
    }
    return this;
  }

  /** What a seat has gained since it sat down, in dollars. Below 0 when it's losing. */
  won(seat = 0): number {
    return (this.table.seats[seat]?.cash ?? NaN) / 100 - this.#cash;
  }

  /** The events of one type, in order. */
  all<T extends TableEvent['type']>(type: T): Extract<TableEvent, { type: T }>[] {
    return this.events.filter((event) => event.type === type) as Extract<TableEvent, { type: T }>[];
  }

  /** How each hand came out, in the order they were settled. */
  get results(): string[] {
    return this.all('settled').map(({ result }) => result);
  }

  /** The ranks the dealer ended up showing. */
  get dealerShowed(): string {
    return this.events
      .flatMap((event) =>
        event.type === 'dealer-dealt' || event.type === 'dealer-turned-over' ? [event.card] : [],
      )
      .map(({ rank }) => rank)
      .join(' ');
  }

  /** The ranks dealt to one hand's place, face up, in order. */
  dealtTo(seat: number, hand = 0): string {
    return this.all('card-dealt')
      .filter((event) => event.seat === seat && event.hand === hand)
      .map(({ card }) => card.rank)
      .join(' ');
  }
}

/** The card stacked under the cut. No test says anything about it. */
const BURNED: Rank = '9';
