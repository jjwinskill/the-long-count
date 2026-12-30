import { shuffle } from '../../engine/shuffle.ts';
import { leaveTable } from '../../heat/heat.ts';
import type { Aids } from '../../progress/aids.ts';
import { chanceAt, type Drawn } from '../../progress/chance.ts';
import {
  beginVisit,
  CHIPS_TO_BEGIN,
  checksFor,
  clearNumbers,
  judgedBy,
  nextTable,
  noteInFreePlay,
  placeOf,
  rulesOf,
  writeWon,
  type Asks,
  type FreePlay,
  type TableChoice,
} from '../../progress/free-play.ts';
import type { SaveSlot } from '../../progress/save.ts';
import { TALK_IN_FREE_PLAY } from '../game/dealer-words.ts';
import {
  cashAt,
  Sitting,
  type SavedSitting,
  type SittingOptions,
  type Stage,
} from '../game/sitting.ts';
import { KeptGame } from '../levels/kept-game.ts';
import { BOSSES, type Arrange, type TableSettings } from '../levels/playthrough.ts';
import type { Waiting } from './words.ts';

/** The table in a saved Free Play, how far along its chance is, and whether the pit boss watched it. */
export interface SavedSeat {
  sitting: SavedSitting;
  drawn: Drawn;
  watched: boolean;
}

export type Free = FreePlay<SavedSeat>;

/**
 * One player's Free Play on this page: from picking a table until picking another one. It joins the
 * table to what's kept, and saves both together after everything that happens, as `Playthrough` does
 * for the Story. The two have nothing else to do with each other.
 */
export class Visit extends KeptGame<Free> {
  readonly #firstShoe: Arrange | null;
  readonly #settings: () => TableSettings;
  #sitting: Sitting | null = null;
  /** What was picked while nobody was at the table, which only knows what it had before. */
  #picked: Pick<TableChoice, 'aids' | 'asks'> | null = null;

  constructor(
    slot: SaveSlot<Free>,
    free: Free,
    settings: () => TableSettings,
    firstShoe: Arrange | null = null,
  ) {
    super(slot, free);
    this.#settings = settings;
    this.#firstShoe = firstShoe;
  }

  get free(): Readonly<Free> {
    return this.game;
  }

  /** Puts the player at the table: a new one, or the one they left when they closed the page. */
  sitAt(stage: Stage): Sitting {
    const settings = this.#settings();
    const { seat } = this.game;
    // As it was, and then as it is now, so that whoever was talking isn't taken for somebody else.
    const heat = seat ? seat.watched : settings.heat;
    this.#sitting = new Sitting(this.#options(heat, settings.talk), stage);
    if (heat !== settings.heat) this.follow(settings);
    const { aids, asks } = this.#picked ?? this.game.choice;
    const had = this.game.choice;
    if (JSON.stringify(aids) !== JSON.stringify(had.aids)) this.setAids(aids);
    if (asks !== had.asks) this.setAsks(asks);
    this.#picked = null;
    return this.#sitting;
  }

  /** The player has changed a setting, here or anywhere else. */
  follow({ heat, talk }: TableSettings): void {
    this.look();
    const sitting = this.#sitting;
    if (this.kept === 'taken' || !sitting) return;
    const { seat } = this.game;
    if (seat) seat.watched = heat;
    sitting.setTalk(talk);
    sitting.setHeat(heat);
  }

  /**
   * Help belongs to a table, and can be changed at any time, even before going back to it. It's written
   * down once somebody is there, so that what's saved and what's on the table are never two things.
   */
  setHelp({ aids, asks }: Pick<TableChoice, 'aids' | 'asks'>): void {
    this.#picked = { aids, asks };
  }

  setAids(aids: Aids): void {
    this.change((free) => {
      free.choice = { ...free.choice, aids };
      this.#sitting?.setAids(aids);
    });
  }

  setAsks(asks: Asks): void {
    this.change((free) => {
      free.choice = { ...free.choice, asks };
      this.#sitting?.setChecks(checksFor(asks, free.choice.decks));
    });
  }

  clearNumbers(): void {
    this.change((free) => clearNumbers(free, isInHand(free)));
  }

  /** The player has left the table, and goes on. The next one is the same again. */
  getUp(): void {
    const sitting = this.game.seat?.sitting;
    if (!sitting?.over) return;
    this.#sitting = null;
    const brings = { cash: cashAt(sitting), heat: leaveTable(sitting.heat) };
    this.change((free) => nextTable(free, brings));
  }

  #options(heat: boolean, talks: boolean): SittingOptions {
    const free = this.game;
    const { choice, seat } = free;
    const chance = chanceAt(free.seed, free.tables, seat?.drawn);
    const place = placeOf(choice);
    let watched = heat;
    return {
      ...judgedBy(choice),
      rules: rulesOf(choice),
      smallestBet: choice.smallestBet,
      cash: CHIPS_TO_BEGIN * choice.smallestBet,
      brings: free.cash,
      others: choice.others,
      aids: choice.aids,
      checks: checksFor(choice.asks, choice.decks),
      shuffle: (cards) => {
        const isFirst = free.tables === 0 && chance.drawn.cards === 0;
        const shoe = shuffle(cards, chance.cards);
        return isFirst && this.#firstShoe ? this.#firstShoe(cards) : shoe;
      },
      random: chance.moments,
      chatter: chance.chatter,
      heat,
      talks,
      boss: BOSSES[place],
      // Virgil only works at the club.
      ...(place === 'club' && { dealer: TALK_IN_FREE_PLAY }),
      ...(free.heat && { remembered: free.heat }),
      ...(seat && { saved: seat.sitting }),
      onNote: (note, seen) => noteInFreePlay(free, note, seen),
      onKeep: (sitting) => {
        watched = free.seat?.watched ?? watched;
        free.seat = { sitting, drawn: chance.drawn, watched };
        writeWon(free, wonAt(sitting) ?? free.wonHere);
        this.keep();
      },
    };
  }
}

/**
 * What somebody has won at this table, tips taken off, once they've seen all that has happened.
 * Null in the middle of a hand: the table may know by then how it ends, and they don't.
 */
function wonAt(sitting: SavedSitting): number | null {
  const { table, seen, since, broughtIn } = sitting;
  const settled = seen === since.length && table.step === 'bets';
  return settled ? cashAt(sitting) - broughtIn : null;
}

/**
 * Picks another table. Whatever is still bet at the last one stays there, as it would in a casino,
 * so nobody can get out of losing a hand by leaving it. When there was nothing left to decide, and
 * only the last cards were on their way, the hand counts as it ends.
 */
export function pickTable(choice: TableChoice, seed: number, last: Readonly<Free> | null): Free {
  if (!last) return beginVisit(choice, seed);
  const before = structuredClone(last) as Free;
  const sitting = before.seat?.sitting;
  if (sitting) writeWon(before, cashAt(sitting) - sitting.broughtIn);
  return beginVisit(choice, seed, before.altogether);
}

/** Whether there's a bet on a hand that isn't over yet, as far as the player has seen. */
export function isInHand({ seat }: Readonly<Free>): boolean {
  if (!seat) return false;
  const { inHand, heat, over } = seat.sitting;
  return inHand && !heat.resting && !over && wonAt(seat.sitting) === null;
}

/**
 * What there is to go back to: how much is there, and whether anything's going on. In the middle of a
 * hand it doesn't say how much. A part of it lies on the table then, and the table may know already
 * how the hand ends, which the player doesn't.
 */
export function waitingAt(free: Readonly<Free>): Waiting {
  const sitting = free.seat?.sitting;
  const isGoingOn = isInHand(free);
  return {
    cash: isGoingOn ? null : sitting ? cashAt(sitting) : free.cash,
    isOver: Boolean(sitting?.over),
  };
}

/**
 * Whether these two would be the same table, whatever help there is at it. The player's own rules are
 * kept while they play by a town's, and make no difference then.
 */
export function isSameTable(one: TableChoice, other: TableChoice): boolean {
  const plain = (table: TableChoice) =>
    JSON.stringify({
      ...table,
      own: table.rulesFrom === 'own' ? table.own : null,
      aids: null,
      asks: null,
    });
  return plain(one) === plain(other);
}

/** Whether that bet would stay at the table, because the player still has something to decide. */
export function losesBet(free: Readonly<Free>): boolean {
  return isInHand(free) && free.seat!.sitting.table.step !== 'bets';
}
