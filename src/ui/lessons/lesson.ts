import { betForCount, mostToBet } from '../../counting/bets.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { COUNT_PLAYS, TAUGHT_NUMBERS } from '../../counting/count-plays.ts';
import { cardsLeft, fairReadings, trueCount } from '../../counting/true-count.ts';
import { decksOf, type Card } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Table } from '../../engine/table.ts';
import {
  drink,
  heatAt,
  LEVERS,
  noticeBet,
  noticeHand,
  STAGES,
  stageOf,
  tip,
  tipCosts,
  type Heat,
  type Lever,
} from '../../heat/heat.ts';
import { stripFor } from '../../progress/count-check.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { cardText } from '../../table/describe.ts';
import { signed } from '../../table/words.ts';
import { CHATTER, pitText, type Boss, type Happened } from '../game/pit-words.ts';
import { PLAYER, PLAYS, type Stage } from '../game/sitting.ts';
import { whyNotText } from '../game/wording.ts';
import { betLines } from './bet-lines.ts';
import { LessonTable } from './lesson-table.ts';
import type { Deal, LessonScript, StepScript } from './script.ts';
import {
  TRIED,
  type CountPlayLine,
  type Keys,
  type Teaching,
  type TeachingView,
} from './teaching.ts';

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
  /** The true count when the player was asked. It stays there while the rest of the hand is played. */
  #trueNow: number | null = null;
  /** What the pit boss thinks in this step, by the same rules as at the table, and what he just saw. */
  #heat: Heat | null = null;
  #pit: { happened: Happened | null; moved: 'closer' | 'back' | null } = NOTHING_YET;
  #chatter: string | null = null;
  /** Has the pit boss look at a hand that's over. */
  #sitsOut = false;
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
    if (!this.#canAnswer || step.ask !== 'play' || !isAboutInsurance(step.right)) return;
    const answer = take ? 'insurance' : 'no insurance';
    if (answer !== step.right) this.#wrong(answer, step.wrong);
    else this.#rightPlay(step.then, () => this.#table.insure(take));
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
    this.#nextCard();
  }

  count(answer: number): void {
    const step = this.#step;
    if (!this.#canAnswer || !asksForANumber(step)) return;
    if (!this.#rightAnswers.includes(answer)) {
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

  pull(lever: Lever): void {
    const step = this.#step;
    const heat = this.#heat;
    if (!this.#canAnswer || step.ask !== 'lever' || !heat || lever !== step.lever) return;
    this.#answered = true;
    switch (lever) {
      case 'tip':
        this.#table.tip(this.#tip);
        this.#react(heat, lever, () => tip(heat));
        break;
      case 'drink':
        this.#react(heat, lever, () => drink(heat));
        this.#chatter = CHATTER[0];
        break;
      case 'walk away':
        // Nobody watches somebody who isn't there.
        this.#heat = null;
        this.#table.leave();
        break;
      case 'sit out':
        this.#react(heat, lever, () => void noticeBet(heat, { bet: 0, last: this.#bet }));
        this.#sitsOut = true;
        this.#wait({ words: step.then, sign: null }, () => this.#deal(step.deal!));
        return;
    }
    this.#say(step.then, null);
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

  /** Every right answer to the number that's asked for. For a count there's only one. */
  get #rightAnswers(): number[] {
    const step = this.#step;
    if (step.ask === 'decks left') return fairReadings(cardsLeft(this.#table.table), step.marks);
    return [step.ask === 'true count' ? this.#trueCountIn(step) : this.#table.running];
  }

  /** The smallest bet at this table, and what a tip costs. */
  get #bet(): Cents {
    return this.#options.level.smallestBet;
  }

  get #tip(): Cents {
    return tipCosts(this.#bet);
  }

  /** The pit boss hears or sees something, and may come closer or go back. */
  #react(heat: Heat, happened: Happened, change: () => void): void {
    const place = () => STAGES.indexOf(stageOf(heat));
    const before = place();
    change();
    const by = place() - before;
    this.#pit = { happened, moved: by === 0 ? null : by > 0 ? 'closer' : 'back' };
  }

  /** A hand from wherever this step's cards come from. */
  #deal(deal: Deal): void {
    this.#table.deal(deal, this.#sameDeckAs(this.#at), this.#step.after);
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
    if (isNewTable(this.#step)) return;
    const from = steps.findLastIndex((step, at) => at < this.#at && isNewTable(step));
    if (from < 0) return;
    for (let at = from; at < this.#at; at++) this.#redo(at);
    this.#stage.skip();
  }

  /** What came of a step that's been done, all at once. */
  #redo(at: number): void {
    const step = this.script.steps[at]!;
    const { deal, after } = step;
    const later = this.#sameDeckAs(at);
    if (step.shuffles) this.#table.shuffle();
    this.#stage.skip();
    if (deal) {
      const last = step.ask === 'pick' ? step.picks.at(-1) : undefined;
      this.#table.deal({ ...deal, ...(last?.next && { next: last.next }) }, later, after);
      this.#table.goOn();
    } else if (after) this.#table.open(later, after);
    this.#stage.skip();
    if (step.ask === 'play') {
      if (isAboutInsurance(step.right)) this.#table.insure(step.right === 'insurance');
      else this.#table.play(step.right);
    }
    if (step.ask === 'lever') {
      if (step.lever === 'tip') this.#table.tip(this.#tip);
      if (step.lever === 'walk away') this.#table.leave();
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
    for (const step of this.script.steps.slice(at + 1)) {
      const { deal } = step;
      if (step.shuffles || isNewTable(step)) break;
      if (deal) deals.push(deal);
    }
    return deals;
  }

  /** The first thing that happens in a step: something is said, and cards may be dealt. */
  #begin(): void {
    const { say, deal, ask, shuffles, after, pit } = this.#step;
    const isSatOut = this.#step.ask === 'lever' && this.#step.lever === 'sit out';
    this.#tried = [];
    this.#answered = ask === undefined;
    this.#card = null;
    this.#words = say;
    this.#sign = null;
    this.#afterwards = null;
    this.#ready = false;
    this.#trueNow = null;
    this.#heat = pit ? heatAt(pit) : null;
    this.#pit = NOTHING_YET;
    this.#chatter = null;
    this.#sitsOut = false;
    if (deal && ask === 'each card') {
      this.#table.dealSlowly(deal);
      this.#nextCard();
      return;
    }
    this.#helped = false;
    if (shuffles) this.#table.shuffle();
    if (deal?.bets && this.#heat) {
      const [heat, { last, now }] = [this.#heat, deal.bets];
      const noticed = noticeBet({ ...heat }, { bet: now * this.#bet, last: last * this.#bet });
      if (noticed) {
        this.#react(heat, noticed, () => {
          noticeBet(heat, { bet: now * this.#bet, last: last * this.#bet });
        });
      }
    }
    // A hand that the player sits out is dealt once they've said so.
    const isDealt = deal !== undefined && !isSatOut;
    if (isDealt) this.#deal(deal);
    else if (after) this.#table.open(this.#sameDeckAs(this.#at), after);
    const isMoving = shuffles || isDealt || (ask === 'bet' && this.#table.clear());
    // With nothing on its way, nobody has to wait for it.
    if (!isMoving) this.#ready = true;
    this.#publish();
  }

  /** The next card to be asked about, or the end of the hand. */
  #nextCard(): void {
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
    if (this.#sitsOut && this.#heat) {
      const heat = this.#heat;
      this.#react(heat, 'sit out', () => void noticeHand(heat, 0));
    }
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
        if (isAboutInsurance(step.right)) {
          const whyNot = { take: tried('insurance'), decline: tried('no insurance') };
          return { type: 'insurance', whyNot };
        }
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
      case 'decks left':
      case 'true count': {
        const { decks } = this.#options.level.rules;
        const question = step.ask === 'count' ? 'running count' : step.ask;
        return { type: 'count', question, strip: stripFor(question, decks) };
      }
      case 'lever': {
        const all = LEVERS.map((lever) => [lever, lever === step.lever ? null : NOT_THIS_ONE]);
        const whyNot = Object.fromEntries(all) as Record<Lever, string | null>;
        return { type: 'lever', whyNot, tip: this.#tip };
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
    const { part, cardValues = false, betTable = false, decks, shares, trayMarks = null } = step;
    const running = this.#runningIn(step);
    const isShown =
      step.running || step.ask === 'bet' || step.ask === 'true count' || decks !== undefined;
    if (step.trueCount && this.#ready) this.#trueNow ??= this.#trueCountIn(step);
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
      trueCount: this.#trueNow,
      countPlays: step.countPlays ? COUNT_PLAY_LINES : null,
      trayMarks,
      pit: this.#heat && {
        stage: stageOf(this.#heat),
        words: pitText({
          boss: BOSS,
          stage: stageOf(this.#heat),
          // Nobody is thrown out of a lesson.
          nearlyOut: null,
          levers: LEVERS,
          ...this.#pit,
        }),
        chatter: this.#chatter,
      },
      score: null,
    };
  }
}

const DECK = decksOf(1).length;
/** The only one that anybody learns this from. */
const BOSS: Boss = 'gus';
const NOTHING_YET = { happened: null, moved: null } as const;
/** On the levers that this step isn't about. */
export const NOT_THIS_ONE = 'Not this one. One at a time.';

/** Each of the plays that go by the count, with where it begins. */
export const COUNT_PLAY_LINES: readonly CountPlayLine[] = [
  { hand: 'Insurance', from: signed(TAUGHT_NUMBERS.insureFrom) },
  ...COUNT_PLAYS.map(({ total, against, from }) => ({
    hand: `${total} against ${against}`,
    from: signed(from),
  })),
];

/** Whether nothing is left of the table that was there in the step before. */
const isNewTable = ({ deal, after }: StepScript) =>
  after !== undefined || (deal !== undefined && !deal.sameDeck);

const isAboutInsurance = (right: string): right is 'insurance' | 'no insurance' =>
  right === 'insurance' || right === 'no insurance';

const asksForANumber = (
  step: StepScript,
): step is Extract<StepScript, { ask: 'count' | 'true count' | 'decks left' }> =>
  step.ask === 'count' || step.ask === 'true count' || step.ask === 'decks left';

/** After one of several that all have to be tried. */
export const AND_THE_OTHER = 'Now try the other one.';

/** A bookmark can be anything by the time it comes back, such as one from a longer lesson. */
function stepFrom(bookmark: unknown, steps: number): number {
  const isOne = typeof bookmark === 'number' && Number.isInteger(bookmark);
  return isOne && bookmark > 0 && bookmark < steps ? bookmark : 0;
}
