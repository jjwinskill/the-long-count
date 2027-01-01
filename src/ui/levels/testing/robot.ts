import { bestBet } from '../../../counting/bets.ts';
import { bestPlay, countPlayNow, shouldInsure } from '../../../counting/strategy.ts';
import { cardsLeft, decksLeft, trueCount } from '../../../counting/true-count.ts';
import { seededRandom, type RandomSource } from '../../../engine/shuffle.ts';
import { LEVERS, type Lever } from '../../../heat/heat.ts';
import type { Aid } from '../../../progress/aids.ts';
import type { Keeper } from '../../../progress/save.ts';
import { SaveSlot } from '../../../progress/save.ts';
import { levelOf, newStory } from '../../../progress/story.ts';
import { PLAYER, type Sitting, type View } from '../../game/sitting.ts';
import { StandIn } from '../../game/stand-in.ts';
import { USUAL_SETTINGS } from '../../../progress/settings.ts';
import { Playthrough, type Game, type TableSettings } from '../playthrough.ts';

/** Storage that's only a list. */
export class Memory implements Keeper {
  readonly texts = new Map<string, string>();
  getItem(key: string): string | null {
    return this.texts.get(key) ?? null;
  }
  setItem(key: string, text: string): void {
    this.texts.set(key, text);
  }
}

/** Somebody who plays whole levels, with everything right but what they've been told to get wrong. */
export interface Robot {
  /** Never bets more than the smallest bet. */
  neverRaises?: boolean;
  /** Gives the running count when the true count is asked for, and bets and plays by it. */
  neverDivides?: boolean;
  /** Takes the shoe for this many decks, whatever the discard tray says. */
  decks?: number;
  /** Plays and insures by the chart alone. */
  chartAlone?: boolean;
  /** The same, but always stands on 16 against a 10. */
  standsOn16?: boolean;
  /** Bets all they have on every hand. */
  allIn?: boolean;
  /** Bets the smallest and eight times that in turn, which is what upsets a pit boss most. */
  jumps?: boolean;
  /** Gives this instead of a count. */
  always?: number;
  /** Loses the count this often, unless it's on the table until the question comes. */
  losesCount?: number;
  /** Gives this many counts wrong, the first ones that nothing helps with, and all others right. */
  slips?: number;
  /** Only once more than this many cards are out. A few cards anybody can count. */
  afterCards?: number;
  /** Uses the aid that helps wherever they'd otherwise be wrong, and asks for it if they have to. */
  asks?: boolean;
  /**
   * How often they do something about the pit boss between two hands, and which. Or only while the
   * running count is on the table by itself.
   */
  pulls?: { often: number; levers?: readonly Lever[]; whileHelped?: boolean };
  /** Gets up from this many tables after three hands each, and stays at every one after that. */
  leavesEarly?: number;
  /**
   * Goes from table to table, this many times from this hand of the level on: plays this many hands
   * at each and walks away. With none it's a hand sat out, just to be asked for the count.
   */
  hops?: { from: number; times: number; hands: number };
  /** How often they close the page, after any move. */
  leaves?: number;
}

export interface Page {
  through: Playthrough;
  stage: StandIn;
  sitting: Sitting | null;
}

/** Plays a game from a level on, through the same code as the page. Tables are only a stand-in. */
export class Player {
  readonly memory = new Memory();
  readonly #robot: Robot;
  readonly #random: RandomSource;
  /** Apart from the rest, so that somebody who leaves the page makes the same moves otherwise. */
  readonly #leaving: RandomSource;
  #page: Page;
  #pages = 0;
  #hopped = 0;
  #slipped = 0;

  readonly #settings: () => TableSettings;

  constructor(
    robot: Robot,
    level: number,
    seed: number,
    /** With a pit boss wherever there is one, if left out. */
    settings: () => TableSettings = () => USUAL_SETTINGS,
  ) {
    this.#robot = robot;
    this.#settings = settings;
    this.#random = seededRandom(seed);
    this.#leaving = seededRandom(-seed);
    this.#page = this.#open(newStory({ name: 'Sam', seed }, level));
  }

  get story(): Readonly<Game> {
    return this.#page.through.story;
  }

  get through(): Playthrough {
    return this.#page.through;
  }

  /** The table they're at, once they've sat down on this page. */
  get sitting(): Sitting | null {
    return this.#page.sitting;
  }

  /** Goes on until the player sees this step. It has to be the next one, and not where they are. */
  playTo(step: Game['step']): void {
    this.playUntil(() => this.story.step === step);
  }

  /** The same for something at the table. */
  playToTable(step: View['step']): void {
    this.playUntil(() => this.isAt(step));
  }

  isAt(step: View['step']): boolean {
    return this.#page.sitting?.view.step === step;
  }

  /** Moves at least once, and gives up if it never comes. */
  playUntil(isThere: () => boolean, most = 40_000): void {
    let moves = 0;
    do {
      this.#move();
      if (this.#leaving() < (this.#robot.leaves ?? 0)) this.reopen();
      moves += 1;
      if (moves > most) throw new Error('It never came to that');
    } while (!isThere());
  }

  /** Opens a game that was saved some other time, as it was written down. */
  load(text: string): void {
    this.memory.setItem('the-long-count.game', text);
    this.reopen();
  }

  /** Sits back down at the table of a game that was just opened. */
  sitBack(): View {
    const page = this.#page;
    page.sitting ??= page.through.sitAt(page.stage);
    return page.sitting.view;
  }

  /** Closes the page and opens it again. */
  reopen(): void {
    const found = this.#slot('looks').look();
    if (found.kind !== 'game') throw new Error(`There's no game any more: ${found.kind}`);
    this.#page = this.#open(found.game);
  }

  #slot(who: string) {
    return new SaveSlot<Game>(this.memory, 'game', who);
  }

  #open(story: Game): Page {
    this.#pages += 1;
    const through = new Playthrough(this.#slot(`page${this.#pages}`), story, null, this.#settings);
    return { through, stage: new StandIn(), sitting: null };
  }

  #move(): void {
    const page = this.#page;
    const { through } = page;
    if (through.story.step !== 'table') {
      through.goOn();
      page.sitting = null;
      return;
    }
    if (!page.sitting) {
      page.stage = new StandIn();
      page.sitting = through.sitAt(page.stage);
    }
    this.#atTheTable(page.sitting);
    // Sometimes they leave while the cards are still coming.
    const leavesHalfway = this.#leaving() < (this.#robot.leaves ?? 0);
    page.stage.playback.advance(leavesHalfway ? 1_500 * this.#leaving() : 60_000);
    if (leavesHalfway) this.reopen();
  }

  #atTheTable(sitting: Sitting): void {
    const { view } = sitting;
    const { table, count } = sitting.saved;
    const level = levelOf(this.story);
    const { neverDivides, decks, standsOn16, asks, always } = this.#robot;
    const { losesCount = 0, afterCards = 0 } = this.#robot;
    const chartAlone = this.#robot.chartAlone || standsOn16;
    const { inShoe } = cardsLeft(table);
    const divided = trueCount(count.running, inShoe);
    const divisor = neverDivides ? 1 : decks;
    const thinks = divisor === undefined ? divided : Math.floor(count.running / divisor);
    /** Whether they've had help: they asked, or it's there anyway and they've read it. */
    const ask = (aid: Aid) => {
      if (!asks) return false;
      sitting.askFor(aid);
      const { aids } = sitting.view;
      if (aid === 'true count') return aids.trueCount !== null;
      return aid === 'bet advice' ? aids.bet !== null : (aids.play ?? aids.insurance) !== null;
    };
    switch (view.step) {
      case 'watch':
        return;
      case 'over':
        this.through.getUp();
        this.#page.sitting = null;
        return;
      case 'broke':
        sitting.buyIn();
        return;
      case 'check': {
        const { question, verdict } = view.check!;
        const canSlip = question !== 'decks left' && sitting.saved.check!.aided === 'no';
        if (verdict) sitting.carryOn();
        else if (canSlip && this.#slipped < (this.#robot.slips ?? 0)) {
          this.#slipped += 1;
          // Too far off for any way to read the tray.
          sitting.answer((question === 'true count' ? divided : count.running) + 9);
        } else if (always !== undefined) sitting.answer(always);
        else if (question === 'decks left') sitting.answer(decks ?? decksLeft(inShoe));
        else if (question === 'running count') {
          const isThere = sitting.saved.check!.aided === 'always there';
          const isLong = count.seen.length > afterCards;
          const lost = !isThere && isLong && this.#random() < losesCount;
          sitting.answer(lost ? count.running + 2 : count.running);
        } else {
          // Whoever asked for it before the hand has some idea of what it is now.
          const asked = asks && sitting.saved.asked.includes('true count');
          sitting.answer(asked ? divided : thinks);
        }
        return;
      }
      case 'bet': {
        const { often = 0, levers = LEVERS, whileHelped = false } = this.#robot.pulls ?? {};
        const { leavesEarly = 0 } = this.#robot;
        const { hands } = sitting.saved.heat;
        if (this.story.tables < leavesEarly && hands >= 3 && view.heat) {
          sitting.pull('walk away');
          return;
        }
        if (view.heat && this.#hop(sitting)) return;
        const now = !whileHelped || view.aids.running !== null;
        if (now && view.bet === 0 && this.#random() < often) {
          const can = levers.filter((lever) => view.heat?.levers[lever] === null);
          const lever = can[Math.floor(this.#random() * can.length)];
          if (lever) {
            sitting.pull(lever);
            return;
          }
        }
        if (asks && neverDivides && thinks !== divided) ask('true count');
        sitting.addChip(this.#bet(sitting, thinks, ask));
        sitting.deal();
        return;
      }
      case 'insurance': {
        const byCount = level.playsBy !== 'chart' && !chartAlone;
        const should = shouldInsure(table, level.playsBy === 'chart' ? null : divided);
        const own = shouldInsure(table, byCount ? thinks : null);
        sitting.insure(own !== should && ask('play advice') ? should : own);
        return;
      }
      case 'play': {
        const byCount = level.playsBy !== 'chart' && !chartAlone;
        const should = bestPlay(table, level.playsBy === 'chart' ? null : divided);
        const stands = standsOn16 && countPlayNow(table)?.total === 16;
        const own = stands ? 'stand' : bestPlay(table, byCount ? thinks : null);
        sitting.play(own !== should && ask('play advice') ? should : own);
      }
    }
  }

  /** Whether there was something to do about going to the next table. */
  #hop(sitting: Sitting): boolean {
    const { from, times, hands } = this.#robot.hops ?? { from: 0, times: 0, hands: 0 };
    if (this.story.card.dealt < from || this.#hopped >= times) return false;
    const { heat } = sitting.saved;
    if (heat.hands < Math.max(1, hands)) {
      if (hands > 0) return false;
      sitting.pull('sit out');
      return true;
    }
    this.#hopped += 1;
    sitting.pull('walk away');
    return true;
  }

  #bet(sitting: Sitting, thinks: number, ask: (aid: Aid) => boolean): number {
    const { table, count } = sitting.saved;
    const { betTable, smallestBet } = levelOf(this.story);
    if (this.#robot.allIn) return sitting.view.most;
    if (this.#robot.jumps) {
      const isHigh = this.story.card.dealt % 2 === 1;
      return Math.min(isHigh ? 8 * smallestBet : smallestBet, sitting.view.most);
    }
    const best = bestBet(table, PLAYER, count.running, betTable);
    if (this.#robot.neverRaises) {
      return best > smallestBet && ask('bet advice') ? best : smallestBet;
    }
    // Twice the smallest is a raise like any other, and doesn't upset anybody in the pit.
    const good = betTable.by === 'true' ? thinks >= 2 : count.running >= 1;
    return Math.min(good ? 2 * smallestBet : smallestBet, sitting.view.most);
  }
}
