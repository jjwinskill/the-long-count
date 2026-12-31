import { betForCount, mostToBet } from '../../counting/bets.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { trueCount } from '../../counting/true-count.ts';
import { decksOf, type Card } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Table } from '../../engine/table.ts';
import { stripFor } from '../../progress/count-check.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { cardText } from '../../table/describe.ts';
import { PLAYER, PLAYS, type Stage } from '../game/sitting.ts';
import { whyNotText } from '../game/wording.ts';
import { betLines } from './bet-lines.ts';
import { LessonTable } from './lesson-table.ts';
import type { Deal, LessonScript, StepScript } from './script.ts';
import { TRIED, type Keys, type Teaching, type TeachingView } from './teaching.ts';

/** What a lesson has to know about the level it's for. */
export type LessonLevel = Pick<AnyLevel, 'rules' | 'smallestBet' | 'betTable' | 'money'>;

/** What a lesson has to tell the page around it. */
export interface LessonOptions {
  level: LessonLevel;
  /** What `onMove` was last given, or anything else for the beginning. */
  from: unknown;
  onMove: (step: number) => void;
  onDone: () => void;
}

/**
 * One lesson that somebody is taking: which step they're at, what they've tried, and what's said
 * now. It deals the hands, waits for the cards, and knows nothing about the page.
 */
export class Lesson implements Teaching {
  readonly script: LessonScript;
  readonly #options: LessonOptions;
  readonly #stage: Stage;
  readonly #table: LessonTable;
  readonly #listeners = new Set<() => void>();
  #at: number;
  /** What's been tried in this step: plays, or the places of picks, or values. */
  #tried: (string | number)[] = [];
  /** The step has been answered, so there's only the way on. */
  #answered = false;
  /** The count was wrong, so every card says what it counts. */
  #helped = false;
  #words: string;
  #sign: TeachingView['sign'] = null;
  /** What to say once the cards have landed. */
  #afterwards: { words: string; sign: TeachingView['sign'] } | null = null;
  /** The card that's being asked about. */
  #card: Card | null = null;
  #ready = false;
  #view: TeachingView;

  constructor(script: LessonScript, stage: Stage, options: LessonOptions) {
    this.script = script;
    this.#options = options;
    this.#stage = stage;
    this.#table = new LessonTable(options.level, stage);
    this.#at = stepFrom(options.from, script.steps.length);
    this.#words = this.#step.say;
    this.#comeBack();
    this.#view = this.#look();
    stage.listen({ caughtUp: () => this.#landed() });
    this.#begin();
  }

  get view(): TeachingView {
    return this.#view;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  next(): void {
    if (!this.#ready || this.#keys.type !== 'next') return;
    if (this.#at === this.script.steps.length - 1) {
      this.#options.onDone();
      return;
    }
    this.#at += 1;
    this.#options.onMove(this.#at);
    this.#begin();
  }

  play(play: Play): void {
    const step = this.#step;
    if (!this.#canAnswer || step.ask !== 'play' || this.#table.whyNot(play)) return;
    if (play !== step.right) this.#wrong(play, step.wrong);
    else this.#rightPlay(step.then, () => this.#table.play(play));
  }

  insure(take: boolean): void {
    const step = this.#step;
    if (!this.#canAnswer || step.ask !== 'play' || step.right !== 'no insurance') return;
    if (take) this.#wrong('insure', step.wrong);
    else this.#rightPlay(step.then, () => this.#table.turnDownInsurance());
  }

  pick(index: number): void {
    const step = this.#step;
    const pick = step.ask === 'pick' ? step.picks[index] : undefined;
    if (!this.#canAnswer || step.ask !== 'pick' || !pick || this.#tried.includes(index)) return;
    if (!step.all && !pick.right) {
      this.#wrong(index, pick.say);
      return;
    }
    this.#tried.push(index);
    const left = step.all ? step.picks.length - this.#tried.length : 0;
    this.#answered = left === 0;
    const words = left > 0 ? `${pick.say} ${AND_THE_OTHER}` : pick.say;
    const sign = step.all ? null : 'right';
    if (pick.next === undefined) {
      this.#say(words, sign);
      return;
    }
    // It goes on from where it was held, however it went on the last time.
    this.#table.dealAgain(step.deal!, pick.next);
    this.#wait({ words, sign }, () => this.#table.goOn());
  }

  call(value: number): void {
    const step = this.#step;
    if (!this.#canAnswer || step.ask !== 'each card' || !this.#card) return;
    const right = hiLoValue(this.#card.rank);
    if (value !== right) {
      if (this.#tried.includes(value)) return;
      this.#wrong(value, step.wrong[right > 0 ? 'plus' : right < 0 ? 'minus' : 'zero']);
      return;
    }
    this.#words = step.say;
    this.#sign = 'right';
    this.#deal();
  }

  count(answer: number): void {
    const step = this.#step;
    if (!this.#canAnswer || (step.ask !== 'count' && step.ask !== 'true count')) return;
    if (answer !== this.#rightCount) {
      // The cards have nothing to do with a count that's only made up.
      this.#helped = step.ask === 'count';
      this.#wrong(answer, step.wrong);
      return;
    }
    this.#answered = true;
    this.#say(step.then, 'right');
  }

  addChip(chip: Cents): void {
    if (!this.#canAnswer || this.#step.ask !== 'bet') return;
    const wish = Math.max(this.#options.level.smallestBet, this.#table.bets + chip);
    this.#changeBet(Math.min(wish, this.#mostToBet));
  }

  clearBet(): void {
    if (this.#canAnswer && this.#step.ask === 'bet') this.#changeBet(0);
  }

  bet(): void {
    const step = this.#step;
    const { bets } = this.#table;
    if (!this.#canAnswer || step.ask !== 'bet' || bets === 0) return;
    const right = this.#rightBetAt(step);
    if (bets !== right) {
      this.#wrong(bets, (bets < right ? step.low : undefined) ?? step.high);
      return;
    }
    this.#answered = true;
    this.#say(step.then, 'right');
  }

  hurry(): void {
    this.#stage.skip();
  }

  /** The table as it is, for judging what the player does. */
  get table(): Readonly<Table> {
    return this.#table.table;
  }

  /** The running count of what has landed. */
  get running(): number {
    return this.#table.running;
  }

  /** What the level's own table says at the count that's shown in a step. */
  #rightBetAt(step: StepScript): Cents {
    const { betTable, smallestBet } = this.#options.level;
    const count = betTable.by === 'true' ? this.#trueCountIn(step) : this.#runningIn(step);
    return betForCount(betTable, count, smallestBet);
  }

  /** The right answer to whichever count is asked for. */
  get #rightCount(): number {
    const step = this.#step;
    return step.ask === 'true count' ? this.#trueCountIn(step) : this.#table.running;
  }

  /** The running count that a step is about. */
  #runningIn({ count }: StepScript): number {
    return count ?? this.#table.running;
  }

  /** The same by the decks that are shown, or by those at this table if none are. */
  #trueCountIn(step: StepScript): number {
    const { shoe, next } = this.#table.table;
    const inShoe = step.decks === undefined ? shoe.length - next : step.decks * DECK;
    return trueCount(this.#runningIn(step), inShoe);
  }

  get #mostToBet(): Cents {
    return mostToBet(this.#table.table.seats[PLAYER]!);
  }

  /** The chips are there at once. What was said about the last bet stays until the next one is made. */
  #changeBet(bet: Cents): void {
    this.#table.bet(bet);
    this.#publish();
  }

  get #step(): StepScript {
    return this.script.steps[this.#at]!;
  }

  get #canAnswer(): boolean {
    return this.#ready && !this.#answered;
  }

  /** Puts everything on the table that was there when the player got to this step. */
  #comeBack(): void {
    const { steps } = this.script;
    if (this.#step.deal && !this.#step.deal.sameDeck) return;
    const from = steps.findLastIndex(
      ({ deal }, at) => at < this.#at && deal !== undefined && !deal.sameDeck,
    );
    if (from < 0) return;
    for (let at = from; at < this.#at; at++) this.#redo(at);
    this.#stage.skip();
  }

  /** What came of a step that's been done, all at once. */
  #redo(at: number): void {
    const step = this.script.steps[at]!;
    const { deal } = step;
    if (step.shuffles) this.#table.shuffle();
    this.#stage.skip();
    if (deal) {
      const last = step.ask === 'pick' ? step.picks.at(-1) : undefined;
      this.#table.deal({ ...deal, ...(last?.next && { next: last.next }) }, this.#sameDeckAs(at));
      this.#table.goOn();
    }
    this.#stage.skip();
    if (step.ask === 'play') {
      if (step.right === 'no insurance') this.#table.turnDownInsurance();
      else this.#table.play(step.right);
    }
    if (step.ask === 'bet') {
      this.#table.clear();
      this.#table.bet(this.#rightBetAt(step));
    }
    this.#stage.skip();
  }

  /** The hands after this one that come from the same deck. All of its cards are chosen at once. */
  #sameDeckAs(at: number): Deal[] {
    const deals: Deal[] = [];
    for (const { deal, shuffles } of this.script.steps.slice(at + 1)) {
      if (shuffles || (deal && !deal.sameDeck)) break;
      if (deal) deals.push(deal);
    }
    return deals;
  }

  /** The first thing that happens in a step: something is said, and cards may be dealt. */
  #begin(): void {
    const { say, deal, ask, shuffles } = this.#step;
    this.#tried = [];
    this.#answered = ask === undefined;
    this.#card = null;
    this.#words = say;
    this.#sign = null;
    this.#afterwards = null;
    this.#ready = false;
    if (deal && ask === 'each card') {
      this.#table.dealSlowly(deal);
      this.#deal();
      return;
    }
    this.#helped = false;
    if (shuffles) this.#table.shuffle();
    if (deal) this.#table.deal(deal, this.#sameDeckAs(this.#at));
    const isMoving = shuffles || deal || (ask === 'bet' && this.#table.clear());
    // With nothing on its way, nobody has to wait for it.
    if (!isMoving) this.#ready = true;
    this.#publish();
  }

  /** The next card to be asked about, or the end of the hand. */
  #deal(): void {
    this.#tried = [];
    this.#ready = false;
    this.#card = this.#table.nextCard();
    const step = this.#step;
    if (!this.#card && step.ask === 'each card') {
      this.#answered = true;
      this.#afterwards = { words: step.then, sign: null };
    }
    this.#publish();
  }

  #wrong(what: string | number, words: string): void {
    this.#tried.push(what);
    this.#say(words, 'wrong');
  }

  #rightPlay(then: string, act: () => void): void {
    this.#answered = true;
    this.#wait({ words: then, sign: 'right' }, act);
  }

  /** What there is to say about it would give away how it ends, so it waits for the cards. */
  #wait(afterwards: { words: string; sign: TeachingView['sign'] }, act: () => void): void {
    this.#ready = false;
    this.#sign = null;
    this.#words = this.#step.say;
    this.#afterwards = afterwards;
    act();
    this.#publish();
  }

  #say(words: string, sign: TeachingView['sign']): void {
    this.#words = words;
    this.#sign = sign;
    this.#publish();
  }

  #landed(): void {
    if (this.#ready) return;
    this.#ready = true;
    if (this.#afterwards) {
      const { words, sign } = this.#afterwards;
      this.#afterwards = null;
      this.#say(words, sign);
    } else this.#publish();
  }

  get #keys(): Keys {
    const step = this.#step;
    if (this.#answered || step.ask === undefined) {
      const isLast = this.#at === this.script.steps.length - 1;
      return { type: 'next', name: isLast ? 'Got it' : 'Next' };
    }
    const tried = (what: string | number) => (this.#tried.includes(what) ? TRIED : null);
    switch (step.ask) {
      case 'play': {
        if (step.right === 'no insurance') return { type: 'insurance', whyNot: tried('insure') };
        const whyNot = (play: Play) => {
          const refusal = this.#table.whyNot(play);
          return refusal ? whyNotText(refusal) : tried(play);
        };
        const all = PLAYS.map((play) => [play, whyNot(play)]);
        return { type: 'play', whyNot: Object.fromEntries(all) as Record<Play, string | null> };
      }
      case 'pick':
        return {
          type: 'pick',
          picks: step.picks.map(({ name, card = null }, index) => ({
            name,
            card,
            whyNot: tried(index),
          })),
        };
      case 'each card':
        return {
          type: 'value',
          card: this.#card ? `The ${cardText(this.#card)}` : '',
          tried: this.#tried as number[],
        };
      case 'count':
      case 'true count': {
        const { decks } = this.#options.level.rules;
        const question = step.ask === 'count' ? 'running count' : 'true count';
        return { type: 'count', question, strip: stripFor(question, decks) };
      }
      case 'bet':
        return { type: 'bet', bet: this.#table.bets, most: this.#mostToBet };
    }
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  #look(): TeachingView {
    const { title, who = 'earl', steps } = this.script;
    const step = this.#step;
    const { part, cardValues = false, betTable = false, decks, shares } = step;
    const running = this.#runningIn(step);
    const isShown = step.ask === 'bet' || decks !== undefined;
    return {
      who,
      title,
      part,
      at: this.#at,
      of: steps.length,
      words: this.#words,
      sign: this.#sign,
      keys: this.#keys,
      ready: this.#ready,
      cardValues: cardValues || this.#helped,
      // Ahead of the cards it would be a riddle: they're on their way, and it's what they come to.
      running: isShown && (this.#ready || !step.deal) ? running : null,
      decks: decks === undefined ? null : { left: decks, share: shares ? running / decks : null },
      bets: betTable ? betLines(this.#options.level) : null,
      score: null,
    };
  }
}

const DECK = decksOf(1).length;

/** After one of several that all have to be tried. */
export const AND_THE_OTHER = 'Now try the other one.';

/** A bookmark can be anything by the time it comes back, such as one from a longer lesson. */
function stepFrom(bookmark: unknown, steps: number): number {
  const isOne = typeof bookmark === 'number' && Number.isInteger(bookmark);
  return isOne && bookmark > 0 && bookmark < steps ? bookmark : 0;
}
