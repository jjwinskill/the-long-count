import { hiLoValue } from '../../src/counting/hi-lo.ts';
import { bestPlay } from '../../src/counting/strategy.ts';
import { act } from '../../src/engine/act.ts';
import { decksOf, type Card, type Rank } from '../../src/engine/card.ts';
import { seededRandom, shuffle, type RandomSource } from '../../src/engine/shuffle.ts';
import { cardsToShuffle, openTable, type Seat, type Table } from '../../src/engine/table.ts';
import {
  chartFor,
  chooseBet,
  chooseInsurance,
  choosePlay,
  decksLeftFor,
  trueCountFor,
  type Skill,
} from './player.ts';
import type { Chart } from '../../src/counting/chart.ts';
import type { Play, TableEvent } from '../../src/engine/events.ts';
import type { Cents } from '../../src/engine/money.ts';
import type { Rules } from '../../src/engine/rules.ts';

/** The table a simulated player sits down at. */
export interface Setting {
  rules: Rules;
  smallestBet: Cents;
  /** Other players, from 0 to 4. They play the chart, bet the smallest bet and never run out. */
  others: number;
  /** Shuffles before every round, which is what published house edges are for. */
  freshShuffle?: boolean;
  /** One card of this rank is always the one that's burned, so it's gone. Only with `freshShuffle`. */
  without?: Rank;
}

/** The player is in the middle, and the seats beside it fill first. */
export const PLAYER = 2;
const OTHER_SEATS = [1, 3, 0, 4];

/** More than anyone could lose, for when running out of money isn't the question. */
export const ENDLESS: Cents = 1e14;

/** Whether this isn't enough for even the smallest bet. */
export function isBroke(cash: Cents, { smallestBet }: Pick<Setting, 'smallestBet'>): boolean {
  return cash < smallestBet;
}

/** Looks on as a round is played. All but `roundOver` are called just before the table changes. */
export interface Watch {
  bet?: (game: SimulatedGame, bet: Cents) => void;
  insurance?: (game: SimulatedGame, take: boolean) => void;
  play?: (game: SimulatedGame, play: Play) => void;
  /** The same for a play by any of the other players. `table.turn` says whose it is. */
  otherPlay?: (game: SimulatedGame, play: Play) => void;
  /** Every card is counted, and nothing is shuffled yet. This is when the game asks for a count. */
  roundOver?: (game: SimulatedGame) => void;
}

/**
 * One player with the skills it's given, at a table run by the game's own engine. The same setting,
 * skill and seed always play the same game.
 *
 * Cards and mistakes come from two separate sources of chance. So with one seed, two players meet
 * the same shoes in the same order, and what differs between them is only their skill.
 */
export class SimulatedGame {
  readonly table: Table;
  readonly seat: Seat;
  readonly skill: Skill;
  /** The right running count of every card that can be seen. */
  running = 0;
  /** What the player thinks it is. */
  thinks = 0;
  /** Shuffles before a round. The shuffle that finishes a round isn't one. */
  shuffles = 0;
  /** Give it a list to have everything that happens added to it. That takes about twice as long. */
  events: TableEvent[] | undefined;
  /** How the next shoe is made from all of its cards. It's only shuffled, if left out. */
  shoeFrom: ((cards: readonly Card[], random: RandomSource) => readonly Card[]) | undefined;

  readonly #cards: RandomSource;
  readonly #slips: RandomSource;
  readonly #chart: Chart;
  readonly #deck: Card[] | null;
  /** One and the same card every time, so that all the others stay in an order that's left to chance. */
  readonly #gone: Card | null;
  /** How far into the shoe the player has counted. */
  #counted = 0;
  /** The dealer's face-down card, which can't be counted yet. */
  #faceDown: Card | null = null;

  constructor(setting: Setting, skill: Skill, cash: Cents, seed: number) {
    this.table = openTable(setting.rules, setting.smallestBet);
    this.skill = skill;
    this.#cards = seededRandom(2 * seed);
    this.#slips = seededRandom(2 * seed + 1);
    this.#chart = chartFor(skill, this.table);
    this.#deck = setting.freshShuffle ? decksOf(setting.rules.decks) : null;
    this.#gone = this.#deck?.find(({ rank }) => rank === setting.without) ?? null;
    this.#do({ type: 'sit', seat: PLAYER, cash });
    for (const seat of OTHER_SEATS.slice(0, setting.others)) {
      this.#do({ type: 'sit', seat, cash: ENDLESS });
    }
    this.seat = this.table.seats[PLAYER]!;
  }

  /** Whether the player can't make even the smallest bet. */
  get broke(): boolean {
    return isBroke(this.seat.cash, this.table);
  }

  /** The true count the player works out right now. */
  get thinksTrue(): number {
    return trueCountFor(this.skill, this.thinks, this.table.shoe.length - this.table.next);
  }

  /** How many decks the player would say are left right now. */
  get thinksDecks(): number {
    return decksLeftFor(this.skill, this.table.shoe.length - this.table.next);
  }

  /** Shuffles if it's time to. `playRound` does it too, so this is for looking before the bet. */
  getReady(): void {
    if (this.#deck) this.#do({ type: 'call-shuffle' });
    if (this.table.waitingFor !== 'shuffle') return;
    const shoe = this.#deck
      ? shuffleTop(this.#deck, this.#cards)
      : [...(this.shoeFrom ?? shuffle)(cardsToShuffle(this.table), this.#cards)];
    if (this.#gone) {
      const at = shoe.indexOf(this.#gone);
      [shoe[0], shoe[at]] = [this.#gone, shoe[0]!];
    }
    this.#do({ type: 'shuffle', shoe });
    this.shuffles += 1;
    this.running = 0;
    this.thinks = 0;
    // The burn card is out of the shoe, but nobody saw it.
    this.#counted = 1;
  }

  /** What the player's bet table says to bet on the next round, going by the count they have. */
  get wantsToBet(): Cents {
    return chooseBet(this.skill, this.table, this.seat, this.thinks);
  }

  /**
   * Plays one round and returns the player's bet, before any double or split. Give it another bet
   * for a player who has something else in mind. 0 sits the round out, if somebody else plays.
   */
  playRound(watch?: Watch, instead?: Cents): Cents {
    const { table } = this;
    if (table.waitingFor === 'shuffle' || this.#deck) this.getReady();
    const bet = instead ?? this.wantsToBet;
    if (bet > 0) watch?.bet?.(this, bet);
    this.#do({ type: 'bet', seat: PLAYER, bet });
    for (const other of OTHER_SEATS) {
      if (table.seats[other]) this.#do({ type: 'bet', seat: other, bet: table.smallestBet });
    }
    this.#do({ type: 'deal' });
    while (table.step !== 'bets') {
      this.#count();
      if (table.waitingFor === 'shuffle') this.#shuffleInMidRound();
      else if (table.turn!.seat !== PLAYER) this.#playForOther(table.turn!.seat, watch);
      else if (table.waitingFor === 'insurance') {
        const take = chooseInsurance(this.skill, table, this.thinks);
        watch?.insurance?.(this, take);
        this.#do({ type: 'insure', seat: PLAYER, take });
      } else {
        const play = choosePlay(this.skill, table, this.#chart, this.thinks);
        watch?.play?.(this, play);
        this.#do({ type: play, seat: PLAYER });
      }
    }
    this.#count();
    watch?.roundOver?.(this);
    return bet;
  }

  #playForOther(seat: number, watch?: Watch): void {
    if (this.table.waitingFor === 'insurance') {
      this.#do({ type: 'insure', seat, take: false });
      return;
    }
    const play = bestPlay(this.table, null);
    watch?.otherPlay?.(this, play);
    this.#do({ type: play, seat });
  }

  /** A simulated player who breaks a rule is a mistake in the simulator, so it stops. */
  #do(action: Parameters<typeof act>[1]): void {
    const refusal = act(this.table, action, this.events);
    if (refusal) throw new Error(`The table refused "${action.type}": ${refusal}`);
  }

  /** Counts the cards that have come out since last time. */
  #count(): void {
    const { shoe, next, dealer } = this.table;
    let end = next;
    if (this.#faceDown && !dealer.faceDown) {
      this.#see(this.#faceDown);
      this.#faceDown = null;
    } else if (!this.#faceDown && dealer.faceDown) {
      // Nobody can act before the dealer has it, so the first time it's there it was dealt last.
      this.#faceDown = dealer.faceDown;
      end -= 1;
    }
    for (; this.#counted < end; this.#counted++) this.#see(shoe[this.#counted]!);
    this.#counted = next;
  }

  #see(card: Card): void {
    const value = hiLoValue(card.rank);
    this.running += value;
    if (this.skill.misses === 0 || this.#slips() >= this.skill.misses) this.thinks += value;
  }

  /** The shoe ran out. The count starts again, from the cards that are still on the table. */
  #shuffleInMidRound(): void {
    const { table } = this;
    this.running = 0;
    for (const seat of table.seats) {
      for (const { cards } of seat?.hands ?? []) {
        for (const { rank } of cards) this.running += hiLoValue(rank);
      }
    }
    for (const { rank } of table.dealer.cards) this.running += hiLoValue(rank);
    // They're in plain sight, so the player gets them right.
    this.thinks = this.running;
    this.#counted = 0;
    this.#do({ type: 'shuffle', shoe: shuffle(cardsToShuffle(table), this.#cards) });
  }
}

const DECK = 52;

/**
 * Shuffles only the first deck's worth of cards into place, which is more than one player can use
 * in a round. The rest stay where they were. A whole shoe before every hand would take longer than
 * playing the hand.
 */
export function shuffleTop(cards: Card[], random: RandomSource): Card[] {
  for (let place = 0; place < DECK; place++) {
    const pick = place + Math.floor(random() * (cards.length - place));
    const card = cards[place]!;
    cards[place] = cards[pick]!;
    cards[pick] = card;
  }
  return cards;
}
