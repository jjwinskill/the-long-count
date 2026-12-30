import type { Cents } from '../../engine/money.ts';
import { shuffle } from '../../engine/shuffle.ts';
import { chanceAt, type Drawn } from '../../progress/chance.ts';
import type { Place } from '../../progress/levels.ts';
import {
  aidsAt,
  finishShoe,
  isLongEnough,
  playsByAt,
  walkOut,
} from '../../progress/report-card.ts';
import type { Kept, SaveSlot } from '../../progress/save.ts';
import {
  getUp,
  goOn,
  levelOf,
  note,
  purseOf,
  skipLevel,
  stakeAt,
  startLevelOver,
  type Left,
  type Story,
} from '../../progress/story.ts';
import { TALK } from '../game/dealer-words.ts';
import type { Boss } from '../game/pit-words.ts';
import {
  cashAt,
  Sitting,
  type SavedSitting,
  type SittingOptions,
  type Stage,
} from '../game/sitting.ts';

/** A table in a saved game: everything about it, and how far along its chance is. */
export interface SavedSeat {
  sitting: SavedSitting;
  drawn: Drawn;
}

export type Game = Story<SavedSeat>;

/** Another order for a shoe, for trying a level with chosen cards. */
export type Arrange = SittingOptions['shuffle'];

const BOSSES: Readonly<Record<Place, Boss>> = {
  // Nobody's watching in the kitchen.
  kitchen: 'dub',
  club: 'dub',
  reno: 'gus',
  stripCasino: 'pruitt',
  calloways: 'pruitt',
};

/**
 * One game that's being played on this page. It joins the story to the table, and saves both
 * together after everything that happens, so there's never a moment when closing the page changes
 * anything.
 */
export class Playthrough {
  static #count = 0;
  /** Another one has another number, even for the same game. */
  readonly id = (Playthrough.#count += 1);
  readonly #slot: SaveSlot<Game>;
  readonly #story: Game;
  readonly #firstShoe: Arrange | null;
  readonly #listeners = new Set<() => void>();
  #kept: Kept;
  #sitting: Sitting | null = null;
  /** Goes up with every change, because the story itself stays the same object. */
  #changes = 0;

  /** From here on the game belongs to this page. */
  constructor(slot: SaveSlot<Game>, story: Game, firstShoe: Arrange | null = null) {
    this.#slot = slot;
    this.#story = story;
    this.#firstShoe = firstShoe;
    this.#kept = slot.take(story);
  }

  get story(): Readonly<Game> {
    return this.#story;
  }

  /** What came of saving it the last time. */
  get kept(): Kept {
    return this.#kept;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly changes = (): number => this.#changes;

  /** Who's in the pit at this level. */
  get boss(): Boss {
    return BOSSES[levelOf(this.#story).place];
  }

  /** The player wants to go on from this step. */
  goOn(): void {
    this.#change(goOn);
  }

  /** On to the next part of what this step shows, without the lessons that the player knows. */
  finishPart(part: number, known: readonly string[] = []): void {
    this.#change((story) => {
      story.at = { part: part + 1, bookmark: null };
      if (known.length > 0) story.known = [...known];
    });
  }

  /** The player knows what this level teaches, and goes on to the next one. */
  skipLevel(): void {
    this.#change(skipLevel);
  }

  /** Where the player is in what this step shows, so that they can carry on from there. */
  setPlace(part: number, bookmark: unknown): void {
    this.#change((story) => {
      story.at = { part, bookmark };
    });
  }

  setHeat(heat: boolean): void {
    this.#change((story) => {
      story.settings.heat = heat;
      if (levelOf(story).watched) this.#sitting?.setHeat(heat);
    });
  }

  /** Puts the player at the table: a new one, or the one they left when they closed the page. */
  sitAt(stage: Stage): Sitting {
    this.#sitting = new Sitting(this.#options(), stage);
    return this.#sitting;
  }

  /** The player has left the table, and has read how it ended. */
  getUp(): void {
    const sitting = this.#sitting;
    if (!sitting?.view.over) return;
    this.#sitting = null;
    this.#change((story) => getUp(story, leftBy(sitting)));
  }

  /** Back to before this level, in the middle of it. */
  startLevelOver(): void {
    const sitting = this.#sitting;
    if (!sitting) return;
    this.#sitting = null;
    this.#change((story) => startLevelOver(story, leftBy(sitting)));
  }

  /**
   * What getting up from this table comes to: whether the level is over then, and how many hands
   * don't count because the player has left in the middle of a shoe.
   */
  get leaving(): { isLevelOver: boolean; lost: number } {
    const card = structuredClone(this.#story.card);
    const lost = this.#sitting?.midShoe ? card.shoe.hands : 0;
    if (lost > 0) walkOut(card);
    return { isLevelOver: isLongEnough(card, levelOf(this.#story)), lost };
  }

  /** Another page may have taken the game over in the meantime. */
  look(): void {
    if (this.#kept === 'taken' || !this.#slot.isTaken) return;
    this.#kept = 'taken';
    this.#tell();
  }

  #options(): SittingOptions {
    const story = this.#story;
    const level = levelOf(story);
    const { rules, smallestBet, money, others, judging, betTable, checks, watched } = level;
    const chance = chanceAt(story.seed, story.tables, story.seat?.drawn);
    const talk = TALK[level.level];
    const aids = () => aidsAt(level, story.broughtBack, story.card.dealt);
    return {
      rules,
      smallestBet,
      money,
      cash: stakeAt(level),
      brings: purseOf(story),
      others,
      judging,
      betTable,
      playsBy: playsByAt(level, story.broughtBack),
      aids: aids(),
      checks,
      shuffle: (cards) => {
        const isFirst = story.tables === 0 && chance.drawn.cards === 0;
        const shoe = shuffle(cards, chance.cards);
        return isFirst && this.#firstShoe ? this.#firstShoe(cards) : shoe;
      },
      random: chance.moments,
      chatter: chance.chatter,
      heat: watched && story.settings.heat,
      boss: this.boss,
      ...(talk && {
        dealer: { ...talk, hello: story.triesBefore > 0 ? talk.again : talk.hello },
      }),
      ...(story.heat && { remembered: story.heat }),
      handsToGo: story.handsToGo,
      ...(story.seat && { saved: story.seat.sitting }),
      level: { aids, isOver: () => isLongEnough(story.card, level) },
      onNote: (what) => note(story, what),
      onShuffled: () => finishShoe(story.card),
      onKeep: (sitting) => {
        story.seat = { sitting, drawn: chance.drawn };
        this.#keep();
      },
    };
  }

  #change(change: (story: Game) => void): void {
    // Whoever has the game now may be somewhere else entirely by this time.
    this.look();
    if (this.#kept === 'taken') return;
    change(this.#story);
    this.#keep();
    this.#tell();
  }

  #keep(): void {
    const before = this.#kept;
    this.#kept = this.#slot.keep(this.#story);
    if (this.#kept !== before) this.#tell();
  }

  #tell(): void {
    this.#changes += 1;
    for (const listener of [...this.#listeners]) listener();
  }
}

/** The player's own money right now, in a game that nobody's playing: at the table, or in their pocket. */
export function cashIn(story: Game): Cents {
  const { seat, cash } = story;
  if (!seat || levelOf(story).money === 'matchsticks') return cash;
  return cashAt(seat.sitting);
}

function leftBy(sitting: Sitting): Left {
  return {
    cash: sitting.cashInHand,
    heat: sitting.remembered,
    handsToGo: sitting.handsToGo,
    midShoe: sitting.midShoe,
  };
}
