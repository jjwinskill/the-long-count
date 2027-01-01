import { replay, type Count, type ReplayStep } from '../counting/count.ts';
import {
  gradeDecksLeft,
  gradeRunningCount,
  gradeTrueCount,
  type Grade,
} from '../counting/grade.ts';
import { decksLeft, fairReadings, type CardsLeft, type Marks } from '../counting/true-count.ts';
import type { TableEvent } from '../engine/events.ts';
import type { Rules } from '../engine/rules.ts';
import type { RandomSource } from '../engine/shuffle.ts';
import type { SkillLine } from './levels.ts';

/** What a count check can ask for. */
export type Question = 'running count' | 'true count' | 'decks left';

/** How strictly answers are judged. It gets stricter as more is taught. */
export interface Judging {
  /** How finely the player judges the decks left. */
  marks: Marks;
  /** How far a true count may be from the game's own. */
  within: 0 | 1;
}

/** When the count is asked for, and what is asked. */
export interface CheckRules {
  /** After one hand in this many. */
  every: number;
  /** Spread at random, with that as the average, so that nobody knows which hand is next. */
  atRandom: boolean;
  /** Also before every shuffle, on top of the others. */
  beforeShuffle: boolean;
  /**
   * The true count is only ever asked for when dividing by the decks left changes the answer.
   * `'every chance'` asks after every hand where it does, on top of the others, because at two
   * decks that's rare. `'in turn'` only asks when a check comes up anyway, and then for either
   * count. Null before it's been taught.
   */
  trueCount: 'every chance' | 'in turn' | null;
  /**
   * With `'any time'` some of the checks ask for the decks left instead. `'early or late'` asks for
   * them on top of the others, and only where the same answer every time won't do: at two decks, one
   * is right most of the time.
   */
  decksLeft: 'any time' | 'early or late' | null;
}

/** What has to be remembered from one check to the next. Plain data, to be saved with the table. */
export interface Checks {
  /** How many more hands until the next one. */
  handsToGo: number;
  /**
   * How many of the cards since the shuffle the player is known to have counted right, because a
   * check said so or showed them. A mistake after that can only be in the cards after these.
   */
  settled: number;
  /** How many cards had been counted when the count was last asked for. 0 since a shuffle. */
  askedAt: number;
}

export function newChecks(rules: CheckRules, random: RandomSource): Checks {
  return { handsToGo: gap(rules, random), settled: 0, askedAt: 0 };
}

/** A number of hands from 1 up to just under twice the average, each as likely as any other. */
function gap({ every, atRandom }: CheckRules, random: RandomSource): number {
  return atRandom ? 1 + Math.floor(random() * (2 * every - 1)) : every;
}

/** Give it every event as it's shown, like the count itself. A shuffle starts everything again. */
export function followChecks(checks: Checks, event: TableEvent): void {
  if (event.type !== 'shuffled') return;
  checks.settled = 0;
  checks.askedAt = 0;
}

/** The table between two hands, once everything that happened has been shown. */
export interface BetweenHands {
  /** The right count of every card since the shuffle. */
  count: Count;
  cards: CardsLeft;
  shuffleDue: boolean;
  judging: Judging;
}

/** Of the checks that could ask for the decks left, this many do. */
const SHARE_OF_DECKS_LEFT = 1 / 3;
/** And of the hands early or late in the shoe, this many. Any fewer, and guessing would often do. */
const SHARE_EARLY_OR_LATE = 3 / 5;

/**
 * Where dividing changes the answer, this many ask for the true count, and the others for the
 * running count. If it were all of them, being asked for the running count would mean that it's
 * close to 0.
 */
const SHARE_OF_TRUE_COUNTS = 1 / 2;
/**
 * The same for one that a level can't end without, whether or not it's time for a check. That's soon
 * enough, because there's a chance after most hands.
 */
const SHARE_ONCE_MISSING = 1 / 2;

/**
 * Call it once after every hand. Says what to ask before the next one, or null to play on.
 *
 * Before a shuffle it's always a count and never the decks left, because that's when a player finds
 * out whether the whole shoe went right.
 *
 * `missing` is what the level can't end without. That's asked at one of the first chances there are,
 * also when it isn't time for a check, or somebody could be waiting for it for an hour.
 */
export function questionAfterHand(
  checks: Checks,
  rules: CheckRules,
  now: BetweenHands,
  random: RandomSource,
  missing: readonly SkillLine[] = [],
): Question | null {
  checks.handsToGo -= 1;
  const itsTime = checks.handsToGo <= 0;
  if (itsTime) checks.handsToGo = gap(rules, random);
  const chances = canAsk(rules, now).filter((line) => missing.includes(line));
  if (chances.includes('true counts') && random() < SHARE_ONCE_MISSING) {
    checks.askedAt = now.count.seen.length;
    return 'true count';
  }
  if (chances.some((line) => line !== 'true counts')) return 'decks left';
  const due = itsTime || (rules.beforeShuffle && now.shuffleDue);
  const everyChance = rules.trueCount === 'every chance' && asksToDivide(now);
  if (!everyChance && !now.shuffleDue && asksForDecks(rules, due, now, random)) return 'decks left';
  return due || everyChance ? askForTheCount(checks, rules, now, random) : null;
}

/** The skills that a question after this hand could show, if it's asked. */
export function canAsk(rules: CheckRules, now: BetweenHands): SkillLine[] {
  const part = partOfShoe(fairReadings(now.cards, now.judging.marks));
  return [
    ...(rules.trueCount !== null && asksToDivide(now) ? (['true counts'] as const) : []),
    ...(rules.decksLeft !== null && part && !now.shuffleDue ? [`decks left ${part}` as const] : []),
  ];
}

function asksForDecks(
  { decksLeft }: CheckRules,
  due: boolean,
  { cards, judging }: BetweenHands,
  random: RandomSource,
): boolean {
  if (decksLeft === null) return false;
  if (decksLeft === 'any time') return due && random() < SHARE_OF_DECKS_LEFT;
  return partOfShoe(fairReadings(cards, judging.marks)) !== null && random() < SHARE_EARLY_OR_LATE;
}

/**
 * Whether these right answers for the decks left are ones that only somebody who looks at the tray
 * gets both of. Early in a two-deck shoe one deck is wrong, and late in it one and a half is. Null
 * in between, where either would do.
 */
export function partOfShoe(rightAnswers: readonly number[]): 'early' | 'late' | null {
  if (!rightAnswers.includes(1)) return 'early';
  return rightAnswers.includes(1.5) ? null : 'late';
}

/**
 * For a player who gets up in the middle of a shoe. For them that's the end of it, like a shuffle,
 * so where the count is asked for before one it's asked for now. Otherwise leaving would be the way
 * out for anybody who has lost the count. Null if they've just been asked, or haven't seen a card.
 */
export function questionBeforeLeaving(
  checks: Checks,
  rules: CheckRules,
  now: BetweenHands,
  random: RandomSource,
): Question | null {
  const seen = now.count.seen.length;
  if (!rules.beforeShuffle || seen === checks.askedAt) return null;
  return askForTheCount(checks, rules, now, random);
}

function askForTheCount(
  checks: Checks,
  rules: CheckRules,
  now: BetweenHands,
  random: RandomSource,
): Question {
  checks.askedAt = now.count.seen.length;
  if (rules.trueCount === null || !asksToDivide(now)) return 'running count';
  if (rules.trueCount === 'every chance') return 'true count';
  return random() < SHARE_OF_TRUE_COUNTS ? 'true count' : 'running count';
}

/** Whether a player who gives the running count when asked for the true count would be wrong. */
export function asksToDivide({ count, cards, judging: { marks, within } }: BetweenHands): boolean {
  const { running } = count;
  return !gradeTrueCount(running, { running, marks }, cards, within).right;
}

/** The numbers an answer is picked from. It always starts at 0, whatever the answer is. */
export interface Strip {
  low: number;
  high: number;
  step: 1 | 0.5;
}

/**
 * Reaches every right answer there can be, and is always the same for the same game, so that it
 * says nothing about the answer. One deck has 20 cards worth +1 and as many worth −1. With so many
 * out of balance there are at least as many cards left, so a true count never gets past 78.
 */
export function stripFor(question: Question, decks: Rules['decks']): Strip {
  switch (question) {
    case 'running count':
      return { low: -20 * decks, high: 20 * decks, step: 1 };
    case 'true count':
      return { low: -78, high: 78, step: 1 };
    case 'decks left':
      return { low: 0, high: decks, step: 0.5 };
  }
}

/** What came of a check. */
export interface Verdict {
  question: Question;
  grade: Grade<number>;
  /** Every right answer, from low to high. */
  rightAnswers: number[];
  /** How the game got its own answer, for a true count. */
  division: { running: number; decksLeft: number } | null;
  /** The cards to go through again, after a wrong count. */
  again: Again | null;
}

export interface Again {
  /** The running count before the first of these cards, which the player had right. */
  from: number;
  steps: ReplayStep[];
}

/**
 * Judges the answer to a check.
 *
 * After a wrong count come the cards since the player last had it right, or since the shuffle. The
 * mistake is one of those, or in dividing. A wrong number of decks left says nothing about the
 * count, so then there are no cards to go through.
 */
export function answerCheck(
  checks: Checks,
  question: Question,
  answer: number,
  { count, cards, judging: { marks, within } }: BetweenHands,
): Verdict {
  const { running, seen } = count;
  if (question === 'decks left') {
    const { rightAnswers, ...grade } = gradeDecksLeft(answer, cards, marks);
    return { question, grade, rightAnswers, division: null, again: null };
  }

  const graded =
    question === 'true count'
      ? gradeTrueCount(answer, { running, marks }, cards, within)
      : { ...gradeRunningCount(answer, running), rightAnswers: { low: running, high: running } };
  const { rightAnswers, ...grade } = graded;
  const { low, high } = rightAnswers;
  const steps = replay(seen);
  const again = grade.right
    ? null
    : { from: steps[checks.settled - 1]?.running ?? 0, steps: steps.slice(checks.settled) };
  // A right true count can come from a wrong running count, so only these two settle it.
  if (again || question === 'running count') checks.settled = seen.length;
  return {
    question,
    grade,
    rightAnswers: Array.from({ length: high - low + 1 }, (_, index) => low + index),
    division: question === 'true count' ? { running, decksLeft: decksLeft(cards.inShoe) } : null,
    again,
  };
}
