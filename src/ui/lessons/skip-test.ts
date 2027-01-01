import type { Play } from '../../engine/events.ts';
import type { AnyLevel } from '../../progress/levels.ts';
import { PLAYS, type Stage } from '../game/sitting.ts';
import { whyNotText } from '../game/wording.ts';
import { listed } from '../levels/listed.ts';
import { LessonTable } from './lesson-table.ts';
import type { Deal } from './script.ts';
import {
  BOTH,
  ONLY_CARDS,
  type Keys,
  type Score,
  type Teaching,
  type TeachingView,
} from './teaching.ts';

/**
 * The test before the first lesson: twelve hands, and nothing's said about any of them until the
 * end. Whoever knows the chart is at level 2 a minute later, and everybody else finds out what the
 * lessons are for.
 */

export type Answer = Play | 'insure' | 'no insurance';

/**
 * The lessons that the test is about, by the names of their files: the title of each, and what it's
 * called in the middle of a sentence. Whoever gets all of a lesson's hands right doesn't need it.
 */
export const SUBJECTS = {
  'hit-or-stand': { title: 'Hit or stand', called: 'when to hit' },
  doubling: { title: 'Doubling', called: 'doubling' },
  aces: { title: 'Aces', called: 'aces' },
  splitting: { title: 'Splitting', called: 'splitting' },
  insurance: { title: 'Insurance', called: 'insurance' },
} as const;
export type Subject = keyof typeof SUBJECTS;

export interface TestHand extends Pick<Deal, 'hand' | 'dealer'> {
  /** The lesson that teaches it. */
  subject: Subject;
  right: Answer;
  /** What's said while it's on the table. It's the same whatever has been answered so far. */
  say: string;
}

/**
 * Every published chart has the same answer for each of these, wherever any two cards can be doubled,
 * and a test makes sure of it. They're also right in Europe, where the dealer takes the second card
 * later. Half of them are about hitting and standing, because that's most of the game.
 */
export const HANDS: readonly TestHand[] = [
  {
    subject: 'hit-or-stand',
    hand: '10 3',
    dealer: '2 9',
    right: 'stand',
    say: 'Here’s your first. What do you do?',
  },
  { subject: 'doubling', hand: '6 5', dealer: '9 7', right: 'double', say: 'Mm-hm. Next.' },
  { subject: 'hit-or-stand', hand: '10 6', dealer: '7 K', right: 'hit', say: 'Take your time.' },
  { subject: 'splitting', hand: '8 8', dealer: '9 6', right: 'split', say: 'And this one?' },
  {
    subject: 'insurance',
    hand: '10 9',
    dealer: 'A 6',
    right: 'no insurance',
    say: 'I’ve got an ace. Insurance?',
  },
  {
    subject: 'hit-or-stand',
    hand: '10 4',
    dealer: '10 7',
    right: 'hit',
    say: 'Look at the cards, not at me.',
  },
  { subject: 'splitting', hand: '10 K', dealer: '6 9', right: 'stand', say: 'Halfway there.' },
  { subject: 'hit-or-stand', hand: '10 2', dealer: '3 J', right: 'hit', say: 'All right. Next.' },
  { subject: 'doubling', hand: '5 4', dealer: '4 10', right: 'double', say: 'Coffee’s cold.' },
  { subject: 'hit-or-stand', hand: '9 7', dealer: '5 10', right: 'stand', say: 'Two more.' },
  { subject: 'hit-or-stand', hand: '10 5', dealer: 'K 8', right: 'hit', say: 'Almost done.' },
  { subject: 'aces', hand: 'A 4', dealer: '5 10', right: 'double', say: 'Last one.' },
];

/** A little under the nine in ten that the level itself asks for, because twelve hands are few. */
export const PASS_MARK = 10;
/**
 * And only this many wrong about hitting and standing. Many people never hit a 12 to 16, whatever the
 * dealer shows. They could know everything else, and would still fail level 2.
 */
export const MOST_WRONG_TO_HIT = 1;

export function rightIn(answers: readonly Answer[]): number {
  return answers.filter((answer, at) => answer === HANDS[at]!.right).length;
}

export function isPassed(answers: readonly Answer[]): boolean {
  const [hitting] = scoresOf(answers);
  return rightIn(answers) >= PASS_MARK && hitting!.of - hitting!.right <= MOST_WRONG_TO_HIT;
}

export function scoresOf(answers: readonly Answer[]): (Score & { subject: Subject })[] {
  return (Object.keys(SUBJECTS) as Subject[]).map((subject) => {
    const hands = HANDS.map((hand, at) => ({ ...hand, answer: answers[at] })).filter(
      (hand) => hand.subject === subject,
    );
    const right = hands.filter(({ answer, right }) => answer === right).length;
    return { subject, name: SUBJECTS[subject].title, right, of: hands.length };
  });
}

/** The lessons that somebody with these answers can do without. */
export function knownBy(answers: readonly Answer[]): Subject[] {
  return scoresOf(answers).flatMap(({ subject, right, of }) => (right === of ? [subject] : []));
}

/** What Earl makes of it, in two sentences. */
export function verdictOn(answers: readonly Answer[]): string {
  const right = rightIn(answers);
  const count = `${right} out of ${HANDS.length}.`;
  if (right === HANDS.length) return `${count} You’ve done this before.`;
  if (isPassed(answers)) return `${count} That’ll do, so let’s get to the good part.`;
  const known = knownBy(answers);
  if (known.length === 0) return `${count} Good, there’s nothing to unlearn.`;
  const missed = (Object.keys(SUBJECTS) as Subject[]).filter((subject) => !known.includes(subject));
  return `${count} We’ll work on ${listed(missed.map((subject) => SUBJECTS[subject].called))}.`;
}

export const OFFER = `Know when to hit and when to stand? ${inWords(HANDS.length)} hands, and we can skip my speech.`;

function inWords(count: number): string {
  return count === 12 ? 'Twelve' : String(count);
}

export interface SkipTestOptions {
  level: Pick<AnyLevel, 'rules' | 'smallestBet'>;
  /** What `onMove` was last given, or anything else for the beginning. */
  from: unknown;
  onMove: (answers: readonly Answer[]) => void;
  /** On to the lessons, all but the ones they've shown that they don't need. */
  onDone: (known: readonly string[]) => void;
  onPass: () => void;
}

export class SkipTest implements Teaching {
  readonly #options: SkipTestOptions;
  readonly #stage: Stage;
  readonly #table: LessonTable;
  readonly #listeners = new Set<() => void>();
  readonly #answers: Answer[];
  #begun: boolean;
  #ready = false;
  #view: TeachingView;

  constructor(stage: Stage, options: SkipTestOptions) {
    this.#options = options;
    this.#stage = stage;
    this.#table = new LessonTable(options.level, stage);
    this.#answers = answersFrom(options.from);
    this.#begun = this.#answers.length > 0;
    this.#view = this.#look();
    stage.listen({
      caughtUp: () => {
        this.#ready = true;
        this.#publish();
      },
    });
    this.#goOn();
  }

  get view(): TeachingView {
    return this.#view;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Whether to be tested at all. Nobody should have to guess twelve times to get to the lessons. */
  pick(index: number): void {
    if (this.#begun) return;
    if (index !== 0) {
      this.#options.onDone([]);
      return;
    }
    this.#begun = true;
    this.#goOn();
  }

  play(play: Play): void {
    if (this.#hand?.right === 'no insurance' || this.#table.whyNot(play)) return;
    this.#answer(play);
  }

  insure(take: boolean): void {
    if (this.#hand?.right === 'no insurance') this.#answer(take ? 'insure' : 'no insurance');
  }

  next(): void {
    if (!this.#begun || this.#hand) return;
    if (isPassed(this.#answers)) this.#options.onPass();
    else this.#options.onDone(knownBy(this.#answers));
  }

  /** Nobody is asked about any of these here. */
  call(): void {}
  count(): void {}
  addChip(): void {}
  clearBet(): void {}
  bet(): void {}

  /** Nobody watches here. */
  pull(): void {}

  hurry(): void {
    this.#stage.skip();
  }

  /** The one on the table, or nothing once they've all been answered. */
  get #hand(): TestHand | undefined {
    return HANDS[this.#answers.length];
  }

  #answer(answer: Answer): void {
    if (!this.#ready || !this.#begun || !this.#hand) return;
    this.#answers.push(answer);
    this.#options.onMove([...this.#answers]);
    this.#goOn();
  }

  #goOn(): void {
    const hand = this.#hand;
    this.#ready = !this.#begun || !hand;
    if (this.#begun && hand) this.#table.deal(hand);
    this.#publish();
  }

  get #keys(): Keys {
    if (!this.#begun) {
      const pick = (name: string) => ({ name, card: null, whyNot: null });
      return { type: 'pick', picks: [pick('Test me'), pick('Teach me')] };
    }
    const hand = this.#hand;
    if (!hand) {
      return { type: 'next', name: isPassed(this.#answers) ? 'On to level 2' : 'Show me' };
    }
    if (hand.right === 'no insurance') return { type: 'insurance', whyNot: BOTH };
    const all = PLAYS.map((play) => {
      const refusal = this.#table.whyNot(play);
      return [play, refusal && whyNotText(refusal)];
    });
    return { type: 'play', whyNot: Object.fromEntries(all) as Record<Play, string | null> };
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  #look(): TeachingView {
    const hand = this.#hand;
    const done = this.#begun && !hand;
    return {
      who: 'earl',
      title: 'Basic strategy',
      part: null,
      at: this.#answers.length,
      of: this.#begun ? HANDS.length : 0,
      words: this.#begun ? (hand?.say ?? verdictOn(this.#answers)) : OFFER,
      sign: null,
      keys: this.#keys,
      ready: this.#ready,
      cardValues: false,
      running: null,
      ...ONLY_CARDS,
      score: done ? scoresOf(this.#answers) : null,
    };
  }
}

const ANSWERS: readonly unknown[] = [...PLAYS, 'insure', 'no insurance'];

/** A bookmark can be anything by the time it comes back. */
function answersFrom(bookmark: unknown): Answer[] {
  const isTheirs =
    Array.isArray(bookmark) &&
    bookmark.length <= HANDS.length &&
    bookmark.every((answer) => ANSWERS.includes(answer));
  return isTheirs ? [...(bookmark as Answer[])] : [];
}
