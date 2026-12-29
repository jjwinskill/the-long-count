import { hiLoValue } from '../../counting/hi-lo.ts';
import type { Card } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { PLAYS, type Stage } from '../game/sitting.ts';
import { whyNotText } from '../game/wording.ts';
import { LessonTable } from './lesson-table.ts';
import type { LessonScript, StepScript } from './script.ts';
import { TRIED, type Keys, type Teaching, type TeachingView } from './teaching.ts';

/** What a lesson has to tell the page around it. */
export interface LessonOptions {
  level: Pick<AnyLevel, 'rules' | 'smallestBet'>;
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

  hurry(): void {
    this.#stage.skip();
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
    if (this.#step.deal) return;
    const from = steps.findLastIndex(({ deal }, at) => at < this.#at && deal !== undefined);
    if (from < 0) return;
    const step = steps[from]!;
    const last = step.ask === 'pick' ? step.picks.at(-1) : undefined;
    this.#table.deal({ ...step.deal!, ...(last?.next && { next: last.next }) });
    this.#table.goOn();
    this.#stage.skip();
    if (step.ask !== 'play') return;
    if (step.right === 'no insurance') this.#table.turnDownInsurance();
    else this.#table.play(step.right);
    this.#stage.skip();
  }

  /** The first thing that happens in a step: something is said, and cards may be dealt. */
  #begin(): void {
    const { say, deal, ask } = this.#step;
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
    if (deal) this.#table.deal(deal);
    else this.#ready = true;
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
        return { type: 'value', tried: this.#tried as number[] };
    }
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  #look(): TeachingView {
    const { title, who = 'earl', steps } = this.script;
    const { part, cardValues = false } = this.#step;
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
      cardValues,
      score: null,
    };
  }
}

/** After one of several that all have to be tried. */
export const AND_THE_OTHER = 'Now try the other one.';

/** A bookmark can be anything by the time it comes back, such as one from a longer lesson. */
function stepFrom(bookmark: unknown, steps: number): number {
  const isOne = typeof bookmark === 'number' && Number.isInteger(bookmark);
  return isOne && bookmark > 0 && bookmark < steps ? bookmark : 0;
}
