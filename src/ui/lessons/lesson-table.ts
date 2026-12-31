import { bestPlay } from '../../counting/strategy.ts';
import { follow, newCount, type Count } from '../../counting/count.ts';
import { act } from '../../engine/act.ts';
import type { Card, Rank } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';
import { look } from '../../engine/look.ts';
import type { Cents } from '../../engine/money.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot, type Action, type Refusal } from '../../engine/why-not.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { ranksIn, stack } from '../game/playing.ts';
import { PLAYER, type Stage } from '../game/sitting.ts';
import type { Deal } from './script.ts';

/** What everybody sits down with, in smallest bets. Nobody runs out in a lesson. */
const CASH = 100;
/** To the player's right. The seats on the other side are under the words. */
export const OTHER = 1;

/**
 * Plays chosen hands at a real table, with the game's own rules, one after another. Everything that
 * will happen is known beforehand, so a hand can be stopped halfway and go on another way.
 */
export class LessonTable {
  readonly #level: Pick<AnyLevel, 'rules' | 'smallestBet'>;
  /** What the player sits down with, in smallest bets. */
  readonly #cash: number;
  readonly #stage: Stage;
  #table: Table;
  /** What has happened at the table, but isn't on its way to the screen yet. */
  #later: TableEvent[] = [];
  /** The cards being cleared away, which waits until something else needs the table. */
  #clearing: TableEvent[] = [];
  /** The count of everything that has landed since the shuffle. */
  #count: Count = newCount();

  constructor(level: Pick<AnyLevel, 'rules' | 'smallestBet'>, stage: Stage, cash = CASH) {
    this.#level = level;
    this.#cash = cash;
    this.#stage = stage;
    this.#table = this.#newTable([]);
    stage.showNow(look(this.#table));
    stage.listen({ shown: (event) => follow(this.#count, event) });
  }

  /**
   * Deals a hand as far as this deal goes. It's from a new deck, unless it says that it isn't.
   * `later` are the ones that will come from the same deck after it.
   */
  deal(deal: Deal, later: readonly Deal[] = []): void {
    const events = this.#begin(deal, later);
    const turned = events.findIndex(({ type }) => type === 'dealer-turned-over');
    const at = deal.holds ? turned + 1 : events.length;
    this.#later = events.slice(at);
    this.#stage.play(events.slice(0, at));
  }

  /** A whole hand, after which the dealer clears the table, as at a casino. */
  dealAndClear(deal: Deal): void {
    const events = this.#begin(deal, []);
    this.#stage.play([...events, ...this.#cleared()]);
  }

  /** A new table with nothing on it, for somebody who bets before the first of these hands. */
  open(coming: readonly Deal[]): void {
    this.#table = this.#newTable(coming.flatMap(cardsOf));
    this.#clearing = [];
    this.#stage.showNow(look(this.#table));
    this.#count = newCount();
  }

  /** The same hand again, up to where it stopped, but at once and with other cards to come. */
  dealAgain(deal: Deal, next: string): void {
    this.deal({ ...deal, next });
    this.#stage.skip();
  }

  /** The hand as far as anybody has to say something about it, one card at a time. */
  dealSlowly(deal: Deal): void {
    this.#later = this.#begin(deal, []);
  }

  /** Shows everything up to the next card that can be seen, and says which that is. */
  nextCard(): Card | null {
    const at = this.#later.findIndex((event) => 'card' in event);
    const now = this.#later.splice(0, at < 0 ? this.#later.length : at + 1);
    this.#stage.play(now);
    const last = now.at(-1);
    return last && 'card' in last ? last.card : null;
  }

  /** Shows whatever has been held back. */
  goOn(): void {
    this.#stage.play(this.#later.splice(0));
  }

  /** The player's move, and then the rest of the hand by the chart. */
  play(play: Play): void {
    this.#finish({ type: play, seat: PLAYER });
  }

  turnDownInsurance(): void {
    this.#finish({ type: 'insure', seat: PLAYER, take: false });
  }

  whyNot(play: Play): Refusal | null {
    return whyNot(this.#table, { type: play, seat: PLAYER });
  }

  /**
   * Clears the table, bets and all, and shuffles everything that's been dealt. `coming` are the hands
   * that the new deck begins with.
   */
  shuffle(coming: readonly Deal[] = []): void {
    this.clear();
    const events: TableEvent[] = [];
    if (!this.#table.shuffleDue) this.#do({ type: 'call-shuffle' }, events);
    const wanted = coming.flatMap(cardsOf);
    this.#do({ type: 'shuffle', shoe: stack(cardsToShuffle(this.#table), wanted) }, events);
    this.#stage.play(events);
  }

  /** Makes room for the next bet, and takes back the last one. Says whether there was any of that. */
  clear(): boolean {
    const events = this.#cleared();
    if (this.bets > 0) this.#do({ type: 'bet', seat: PLAYER, bet: 0 }, events);
    this.#stage.play(events);
    return events.length > 0;
  }

  /** Puts this much on the next hand, whatever was there before. */
  bet(bet: Cents): void {
    if (bet === this.bets) return;
    const events: TableEvent[] = [];
    this.#do({ type: 'bet', seat: PLAYER, bet }, events);
    // A quick player doesn't wait for one chip to land before throwing the next.
    this.#stage.skip();
    this.#stage.play(events);
  }

  /** What the player has bet on the next hand. */
  get bets(): Cents {
    return this.#table.seats[PLAYER]!.hands[0]?.bet ?? 0;
  }

  /** The running count of what has landed. */
  get running(): number {
    return this.#count.running;
  }

  /** The table as it is, for judging what the player does. */
  get table(): Readonly<Table> {
    return this.#table;
  }

  /** The first cards of a hand, and whatever happens before the player is asked anything. */
  #begin(deal: Deal, later: readonly Deal[]): TableEvent[] {
    const clearing = deal.sameDeck ? this.#cleared() : [];
    const events: TableEvent[] = [];
    if (!deal.sameDeck) this.open([deal, ...later]);
    const isThere = this.#table.seats[OTHER] !== null;
    if (isThere !== (deal.other !== undefined)) {
      this.#do(
        isThere
          ? { type: 'leave', seat: OTHER }
          : { type: 'sit', seat: OTHER, cash: CASH * this.#level.smallestBet },
        events,
      );
    }
    const bet = this.#level.smallestBet;
    if (deal.other) this.#do({ type: 'bet', seat: OTHER, bet }, events);
    // Somebody who has just been asked for a bet plays the next hand with it.
    if (this.bets === 0) this.#do({ type: 'bet', seat: PLAYER, bet }, events);
    this.#do({ type: 'deal' }, events);
    this.#othersPlay(events);
    for (const play of deal.plays ?? []) this.#do({ type: play, seat: PLAYER }, events);
    return [...clearing, ...this.#stays(events)];
  }

  #finish(action: Action): void {
    const events: TableEvent[] = [];
    this.#do(action, events);
    this.#othersPlay(events);
    while (this.#table.step !== 'bets') {
      this.#do({ type: bestPlay(this.#table, null), seat: PLAYER }, events);
    }
    this.#stage.play(this.#stays(events));
  }

  #othersPlay(events: TableEvent[]): void {
    const table = this.#table;
    while (table.step !== 'bets' && table.turn?.seat === OTHER) {
      this.#do(
        table.waitingFor === 'insurance'
          ? { type: 'insure', seat: OTHER, take: false }
          : { type: bestPlay(table, null), seat: OTHER },
        events,
      );
    }
  }

  /** The cards stay on the table for as long as somebody is talking about them. */
  #stays(events: TableEvent[]): TableEvent[] {
    this.#clearing = events.filter(({ type }) => type === 'round-over');
    return events.filter(({ type }) => type !== 'round-over');
  }

  #cleared(): TableEvent[] {
    return this.#clearing.splice(0);
  }

  #newTable(wanted: readonly Rank[]): Table {
    const { rules, smallestBet } = this.#level;
    const table = openTable(rules, smallestBet);
    act(table, { type: 'shuffle', shoe: stack(cardsToShuffle(table), wanted) });
    act(table, { type: 'sit', seat: PLAYER, cash: this.#cash * smallestBet });
    return table;
  }

  #do(action: Action, events: TableEvent[]): void {
    const refusal = act(this.#table, action, events);
    if (refusal) throw new Error(`The table refused to ${action.type}: ${refusal}.`);
  }
}

/** The cards of a hand in the order they leave the deck. */
export function cardsOf({ hand, dealer, next, other }: Deal): Rank[] {
  const two = (text = ''): (Rank | undefined)[] => [ranksIn(text)[0], ranksIn(text)[1]];
  const [first, second] = [two(other), two(hand)];
  const [shows, faceDown] = two(dealer);
  const inOrder = [first[0], second[0], shows, first[1], second[1], faceDown];
  return [...inOrder.filter((rank) => rank !== undefined), ...ranksIn(next ?? null)];
}
