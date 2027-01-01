import type { Cents } from '../../engine/money.ts';
import { chanceAt, type Drawn } from '../../progress/chance.ts';
import { showsDecksLeft, type Place } from '../../progress/levels.ts';
import { nextShoe, missingIn } from '../../progress/next-shoe.ts';
import {
  aidsAt,
  finishShoe,
  isLongEnough,
  playsByAt,
  walkOut,
} from '../../progress/report-card.ts';
import type { SaveSlot } from '../../progress/save.ts';
import { USUAL_SETTINGS, type Settings } from '../../progress/settings.ts';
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
import { answerAtOnce, lastAnswer } from './at-once.ts';
import { KeptGame } from './kept-game.ts';

/** A table in a saved game: everything about it, and how far along its chance is. */
export interface SavedSeat {
  sitting: SavedSitting;
  drawn: Drawn;
}

export type Game = Story<SavedSeat>;

/** Another order for a shoe, for trying a level with chosen cards. */
export type Arrange = SittingOptions['shuffle'];

/** The settings that a table goes by. */
export type TableSettings = Pick<Settings, 'heat' | 'talk'>;

/** Who's in the pit in each place. */
export const BOSSES: Readonly<Record<Place, Boss>> = {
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
export class Playthrough extends KeptGame<Game> {
  readonly #firstShoe: Arrange | null;
  readonly #settings: () => TableSettings;
  #sitting: Sitting | null = null;
  /** Only a setting is being changed. */
  #isFollowing = false;

  constructor(
    slot: SaveSlot<Game>,
    story: Game,
    firstShoe: Arrange | null = null,
    settings: () => TableSettings = () => USUAL_SETTINGS,
  ) {
    super(slot, story);
    this.#firstShoe = firstShoe;
    this.#settings = settings;
  }

  get story(): Readonly<Game> {
    return this.game;
  }

  /** Who's in the pit at this level. */
  get boss(): Boss {
    return BOSSES[levelOf(this.game).place];
  }

  /** The player wants to go on from this step. */
  goOn(): void {
    this.change(goOn);
  }

  /** On to the next part of what this step shows, without the lessons that the player knows. */
  finishPart(part: number, known: readonly string[] = []): void {
    this.change((story) => {
      story.at = { part: part + 1, bookmark: null };
      if (known.length > 0) story.known = [...known];
    });
  }

  /** The player knows what this level teaches, and goes on to the next one. */
  skipLevel(): void {
    this.change(skipLevel);
  }

  /** Where the player is in what this step shows, so that they can carry on from there. */
  setPlace(part: number, bookmark: unknown): void {
    this.change((story) => {
      story.at = { part, bookmark };
    });
  }

  /**
   * The player has changed a setting, here or anywhere else. That's no part of the game, so nothing
   * is saved by it: whatever somebody does in Free Play, the saved game stays as it was.
   */
  follow({ heat, talk }: TableSettings): void {
    this.look();
    if (this.kept === 'taken') return;
    this.#isFollowing = true;
    if (levelOf(this.game).watched) this.#sitting?.setHeat(heat);
    this.#sitting?.setTalk(talk);
    this.#isFollowing = false;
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
    this.change((story) => getUp(story, leftBy(sitting)));
  }

  /** Back to before this level, in the middle of it. */
  startLevelOver(): void {
    const sitting = this.#sitting;
    if (!sitting) return;
    this.#sitting = null;
    this.change((story) => startLevelOver(story, leftBy(sitting)));
  }

  /**
   * What getting up from this table comes to: whether the level is over then, and how many hands
   * don't count because the player has left in the middle of a shoe.
   */
  get leaving(): { isLevelOver: boolean; lost: number } {
    const card = structuredClone(this.game.card);
    const lost = this.#sitting?.midShoe ? card.shoe.hands : 0;
    if (lost > 0) walkOut(card);
    return { isLevelOver: isLongEnough(card, levelOf(this.game)), lost };
  }

  #options(): SittingOptions {
    const story = this.game;
    const settings = this.#settings();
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
      showsDecksLeft: showsDecksLeft(level),
      shuffle: (cards) => {
        const isFirst = story.tables === 0 && chance.drawn.cards === 0;
        const shoe = nextShoe(cards, chance.cards, level, story.card);
        return isFirst && this.#firstShoe ? this.#firstShoe(cards) : shoe;
      },
      random: chance.moments,
      chatter: chance.chatter,
      heat: watched && settings.heat,
      talks: settings.talk,
      boss: this.boss,
      ...(talk && {
        dealer: { ...talk, hello: story.triesBefore > 0 ? talk.again : talk.hello },
      }),
      ...(story.heat && { remembered: story.heat }),
      handsToGo: story.handsToGo,
      ...(story.seat && { saved: story.seat.sitting }),
      level: {
        aids,
        isOver: () => isLongEnough(story.card, level),
        missing: () => missingIn(level, story.card),
        ...(level.answersAtOnce && {
          answer: answerAtOnce,
          lastAnswer: () => lastAnswer(story.card),
        }),
      },
      onNote: (what) => {
        note(story, what);
        // The dealer goes faster or slower from here on, and that's up to the page.
        if (what.type === 'count-check' && story.streak.changed) this.tell();
      },
      onShuffled: () => finishShoe(story.card),
      onKeep: (sitting) => {
        story.seat = { sitting, drawn: chance.drawn };
        if (!this.#isFollowing) this.keep();
      },
    };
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
