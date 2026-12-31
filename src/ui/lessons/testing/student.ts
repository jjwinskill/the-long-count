import type { Card } from '../../../engine/card.ts';
import type { Play } from '../../../engine/events.ts';
import type { Rules } from '../../../engine/rules.ts';
import { hiLoValue } from '../../../counting/hi-lo.ts';
import { betForCount } from '../../../counting/bets.ts';
import { trueCount } from '../../../counting/true-count.ts';
import { findLevel } from '../../../progress/levels.ts';
import { CHIPS } from '../../../table/chips.ts';
import { describe } from '../../../table/describe.ts';
import { show, shownFrom, type Shown } from '../../../table/shown.ts';
import { StandIn } from '../../game/stand-in.ts';
import { chipsToBetWith } from '../../game/wording.ts';
import { PARTS } from '../../levels/parts.ts';
import { Lesson } from '../lesson.ts';
import { LESSONS } from '../lessons.ts';
import { tableFor, type TaughtAt } from '../table-for.ts';
import { wordsIn } from '../problems.ts';
import type { LessonScript } from '../script.ts';
import type { TeachingView } from '../teaching.ts';

/** Slow for a grown-up: 200 words a minute, in thousandths of a second for each. */
const FOR_A_WORD = 300;
/** To see what there is to press, and press it. */
const TO_PRESS = 900;
/** To count one card, for somebody who has only just learned it, and to set the number by one. */
const TO_COUNT = 700;
const TO_SET = 250;
/** To divide by the decks left, and to round it. */
const TO_DIVIDE = 1_500;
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

  readonly level: TaughtAt;
  /** How many cards they had counted the last time they were asked. */
  #counted = 0;

  constructor(
    script: LessonScript,
    from: unknown = null,
    level = levelWith(script),
    /** Somewhere else than at the level's own table. */
    rules: Rules = findLevel(level).rules,
  ) {
    this.level = { ...tableFor(script, findLevel(level)), rules };
    this.lesson = new Lesson(script, this.stage, {
      level: this.level,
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
      case 'count': {
        if (view.keys.question === 'true count') {
          const right = this.trueCount;
          this.#wait(TO_DIVIDE + Math.abs(right) * TO_SET);
          lesson.count(right);
          break;
        }
        const { running, counted } = this;
        // Fewer than before means that there's a new deck, so all of them are new.
        const added = counted < this.#counted ? counted : counted - this.#counted;
        this.#wait(added * TO_COUNT + Math.abs(running) * TO_SET);
        this.#counted = counted;
        lesson.count(running);
        break;
      }
      case 'bet': {
        const { betTable, smallestBet } = this.level;
        const byTrue = betTable.by === 'true';
        if (byTrue) this.#wait(TO_DIVIDE);
        const right = betForCount(betTable, byTrue ? this.trueCount : view.running!, smallestBet);
        const [chip] = chipsToBetWith(CHIPS, smallestBet, 1);
        const onTheTable = () => (this.view.keys.type === 'bet' ? this.view.keys.bet : right);
        while (onTheTable() < right) {
          this.#wait(TO_SET);
          lesson.addChip(chip!);
        }
        this.#wait(TO_PRESS);
        lesson.bet();
        break;
      }
    }
  }

  /** The last card that has landed face up. */
  get lastCard(): Card {
    const event = this.stage.given.findLast((event) => 'card' in event);
    return (event as { card: Card }).card;
  }

  /** The running count of every card since the shuffle, from what has been on the screen. */
  get running(): number {
    return this.#seen.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);
  }

  /** What the count on the page comes to, divided by the decks on the page. */
  get trueCount(): number {
    const { running, decks } = this.view;
    return trueCount(running!, decks!.left * 52);
  }

  /** How many cards that is. */
  get counted(): number {
    return this.#seen.length;
  }

  get #seen(): Card[] {
    const from = this.stage.given.findLastIndex(({ type }) => type === 'shuffled');
    return this.stage.given.slice(from + 1).flatMap((event) => ('card' in event ? event.card : []));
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

/** The level that has this lesson, or the first one for a lesson that no level has. */
function levelWith(script: LessonScript): number {
  const [level] =
    Object.entries(PARTS).find(([, { before = [] }]) =>
      before.some((part) => 'lesson' in part && LESSONS.get(part.lesson) === script),
    ) ?? [];
  return Number(level ?? 1);
}
