import type { Card } from '../../../engine/card.ts';
import type { Play } from '../../../engine/events.ts';
import { hiLoValue } from '../../../counting/hi-lo.ts';
import { findLevel } from '../../../progress/levels.ts';
import { describe } from '../../../table/describe.ts';
import { show, shownFrom, type Shown } from '../../../table/shown.ts';
import { StandIn } from '../../game/stand-in.ts';
import { Lesson } from '../lesson.ts';
import { wordsIn } from '../problems.ts';
import type { LessonScript } from '../script.ts';
import type { TeachingView } from '../teaching.ts';

/** Slow for a grown-up: 200 words a minute, in thousandths of a second for each. */
const FOR_A_WORD = 300;
/** To see what there is to press, and press it. */
const TO_PRESS = 900;
const TICK = 20;

/** Somebody who takes a lesson, reads everything, and never makes a mistake unless told to. */
export class Student {
  readonly stage = new StandIn('full');
  readonly lesson: Lesson;
  readonly kept: number[] = [];
  /** Everything that has been on the screen, in order. */
  readonly read: string[] = [];
  /** How long it has all taken, in thousandths of a second. */
  time = 0;
  /** When there was first something to answer, and not only to read. */
  firstTouch: number | null = null;
  done = 0;

  constructor(script: LessonScript, from: unknown = null, level = 1) {
    const { rules, smallestBet } = findLevel(level);
    this.lesson = new Lesson(script, this.stage, {
      level: { rules, smallestBet },
      from,
      onMove: (step) => this.kept.push(step),
      onDone: () => (this.done += 1),
    });
  }

  get view(): TeachingView {
    return this.lesson.view;
  }

  /** What's on the table, as a screen reader has it. */
  get table(): string[] {
    const shown: Shown = shownFrom(this.stage.opened!);
    for (const event of this.stage.given) show(shown, event);
    return describe(shown);
  }

  /** Reads what's there, and waits for the cards if they take longer. */
  look(): void {
    const from = this.time;
    const { words } = this.view;
    // The question stays there while the cards are on their way, and nobody reads it twice.
    const isNew = this.read.at(-1) !== words;
    if (isNew) this.read.push(words);
    const reading = isNew ? wordsIn(words) * FOR_A_WORD : 0;
    while (!this.view.ready || this.time - from < reading) {
      this.#wait(TICK);
      if (this.time - from > 60_000) throw new Error(`Nothing comes after "${words}".`);
    }
    if (this.view.words !== words) this.look();
  }

  #wait(milliseconds: number): void {
    this.stage.playback.advance(milliseconds);
    this.time += milliseconds;
  }

  /** The right answer to whatever is asked, or on to the next step. */
  answer(): void {
    const { lesson, view } = this;
    const step = this.#script.steps[view.at]!;
    if (view.keys.type !== 'next') this.firstTouch ??= this.time;
    this.#wait(TO_PRESS);
    switch (view.keys.type) {
      case 'next':
        lesson.next();
        break;
      case 'play':
        lesson.play((step as { right: Play }).right);
        break;
      case 'insurance':
        lesson.insure(false);
        break;
      case 'pick': {
        if (step.ask !== 'pick') break;
        const { picks } = view.keys;
        lesson.pick(
          picks.findIndex(({ whyNot }, at) => !whyNot && (step.all || step.picks[at]!.right)),
        );
        break;
      }
      case 'value':
        lesson.call(hiLoValue(this.lastCard.rank));
        break;
    }
  }

  /** The last card that has landed face up. */
  get lastCard(): Card {
    const event = this.stage.given.findLast((event) => 'card' in event);
    return (event as { card: Card }).card;
  }

  /** From here to the end of the lesson. */
  finish(): this {
    for (let moves = 0; this.done === 0; moves++) {
      if (moves > 100) throw new Error('This lesson has no end.');
      this.look();
      this.answer();
    }
    return this;
  }

  /** To the beginning of a step, once its cards have landed. */
  goTo(step: number): this {
    for (let moves = 0; this.view.at < step; moves++) {
      if (moves > 100) throw new Error(`There’s no way to step ${step}.`);
      this.look();
      this.answer();
    }
    this.look();
    return this;
  }

  get #script(): LessonScript {
    return this.lesson.script;
  }
}
