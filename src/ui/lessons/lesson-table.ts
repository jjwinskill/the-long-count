import { bestPlay } from '../../counting/strategy.ts';
import { act } from '../../engine/act.ts';
import type { Card } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';
import { look, type TableView } from '../../engine/look.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { whyNot, type Action, type Refusal } from '../../engine/why-not.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { ranksIn, stack } from '../game/playing.ts';
import { PLAYER, type Stage } from '../game/sitting.ts';
import type { Deal } from './script.ts';

/** What the player sits down with, in smallest bets. Nobody runs out in a lesson. */
const CASH = 100;

/**
 * Plays chosen hands at a real table, with the game's own rules, one after another. Everything that
 * will happen is known beforehand, so a hand can be stopped halfway and go on another way.
 */
export class LessonTable {
  readonly #level: Pick<AnyLevel, 'rules' | 'smallestBet'>;
  readonly #stage: Stage;
  #table: Table;
  /** What has happened at the table, but isn't on its way to the screen yet. */
  #later: TableEvent[] = [];

  constructor(level: Pick<AnyLevel, 'rules' | 'smallestBet'>, stage: Stage) {
    this.#level = level;
    this.#stage = stage;
    this.#table = this.#newTable('');
    stage.showNow(look(this.#table));
  }

  /** Deals a hand from the first card on, as far as this deal goes. */
  deal(deal: Deal): void {
    const { before, events } = this.#hand(deal);
    this.#stage.showNow(before);
    this.#show(events, deal);
  }

  /** The same hand again, up to where it stopped, but at once and with other cards to come. */
  dealAgain(deal: Deal, next: string): void {
    this.deal({ ...deal, next });
    this.#stage.skip();
  }

  /** The hand as far as anybody has to say something about it, one card at a time. */
  dealSlowly(deal: Deal): void {
    const { before, events } = this.#hand(deal);
    this.#stage.showNow(before);
    this.#later = events;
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

  /** The table as it is, for judging what the player does. */
  get table(): Readonly<Table> {
    return this.#table;
  }

  #hand(deal: Deal): { before: TableView; events: TableEvent[] } {
    const { hand, dealer, next = '', plays = [] } = deal;
    const [first, second] = hand.split(' ');
    const [shows, faceDown] = dealer.split(' ');
    this.#table = this.#newTable(`${first} ${shows} ${second} ${faceDown} ${next}`);
    const before = look(this.#table);
    const events: TableEvent[] = [];
    this.#do({ type: 'bet', seat: PLAYER, bet: this.#level.smallestBet }, events);
    this.#do({ type: 'deal' }, events);
    for (const play of plays) this.#do({ type: play, seat: PLAYER }, events);
    return { before, events: staysThere(events) };
  }

  #show(events: TableEvent[], { holds }: Deal): void {
    const turned = events.findIndex(({ type }) => type === 'dealer-turned-over');
    const at = holds ? turned + 1 : events.length;
    this.#later = events.slice(at);
    this.#stage.play(events.slice(0, at));
  }

  #finish(action: Action): void {
    const events: TableEvent[] = [];
    this.#do(action, events);
    while (this.#table.step !== 'bets') {
      this.#do({ type: bestPlay(this.#table, null), seat: PLAYER }, events);
    }
    this.#stage.play(staysThere(events));
  }

  #newTable(wanted: string): Table {
    const { rules, smallestBet } = this.#level;
    const table = openTable(rules, smallestBet);
    act(table, { type: 'shuffle', shoe: stack(cardsToShuffle(table), ranksIn(wanted)) });
    act(table, { type: 'sit', seat: PLAYER, cash: CASH * smallestBet });
    return table;
  }

  #do(action: Action, events: TableEvent[]): void {
    const refusal = act(this.#table, action, events);
    if (refusal) throw new Error(`The table refused to ${action.type}: ${refusal}.`);
  }
}

/** The cards stay on the table for as long as somebody is talking about them. */
function staysThere(events: TableEvent[]): TableEvent[] {
  return events.filter(({ type }) => type !== 'round-over');
}
