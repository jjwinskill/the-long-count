import { whyNot, whoseTurn, type Refusal } from '../engine/why-not.ts';
import {
  bestBet,
  countToBetBy,
  leastRaise,
  mostToBet,
  stepForCount,
  type BetTable,
} from './bets.ts';
import { exactChart, TAUGHT_CHART } from './chart.ts';
import { bestPlay, countPlayNow, shouldInsure, whyNotInsure } from './strategy.ts';
import {
  cardsLeft,
  decksLeft,
  fairReadings,
  fairTrueCounts,
  trueCount,
  type CardsLeft,
  type Marks,
  type Range,
} from './true-count.ts';
import { exactNumbers, TAUGHT_NUMBERS, type CountPlay } from './count-plays.ts';
import type { Card } from '../engine/card.ts';
import type { Play } from '../engine/events.ts';
import type { Cents } from '../engine/money.ts';
import type { Table } from '../engine/table.ts';

/**
 * Every grade is for one answer. It's plain data that keeps nothing from the table, so it can be
 * saved, added up, and explained on the report card later.
 *
 * Grade a bet, an insurance answer or a play before handing it to `act`, because the table changes.
 */
export interface Grade<Answer> {
  right: boolean;
  answer: Answer;
  /** What the game itself would have answered. Others can be right too. */
  best: Answer;
}

/** What a play or a bet is judged by, once the count matters. */
export interface CountNow {
  /** The right running count, whatever the player thinks it is. */
  running: number;
  /** How finely the player is asked to judge the decks left. */
  marks: Marks;
}

/** A running count is exact or it's wrong. */
export function gradeRunningCount(answer: number, running: number): Grade<number> {
  return { right: answer === running, answer, best: running };
}

export interface TrueCountGrade extends Grade<number> {
  /** Every whole number from `low` to `high` was right. */
  rightAnswers: Range;
}

/**
 * `within` is how far a true count may be from the game's own: 1 through level 7, and 0 after that.
 * Whatever follows from a fair reading of the decks left is right too, but nothing beyond it.
 */
export function gradeTrueCount(
  answer: number,
  { running, marks }: CountNow,
  cards: CardsLeft,
  within: 0 | 1,
): TrueCountGrade {
  const best = trueCount(running, cards.inShoe);
  const fair = fairTrueCounts(running, cards, marks);
  const low = Math.min(fair.low, best - within);
  const high = Math.max(fair.high, best + within);
  return {
    right: Number.isInteger(answer) && low <= answer && answer <= high,
    answer,
    best,
    rightAnswers: { low, high },
  };
}

export interface DecksLeftGrade extends Grade<number> {
  rightAnswers: number[];
}

export function gradeDecksLeft(answer: number, cards: CardsLeft, marks: Marks): DecksLeftGrade {
  const rightAnswers = fairReadings(cards, marks);
  return {
    right: rightAnswers.includes(answer),
    answer,
    best: decksLeft(cards.inShoe),
    rightAnswers,
  };
}

export interface BetGrade extends Grade<Cents> {
  /** The counts it was judged by, from the count that the bet table goes by. */
  counts: Range;
  /** The smallest bet was right. */
  smallestIsRight: boolean;
  /** This much or more was right, with no upper limit. Null when raising was wrong. */
  rightFrom: Cents | null;
}

/**
 * Grades the bet a seat is about to make, or has just made, for the next round. If a shuffle is due,
 * that round starts a new count, so only the smallest bet is right. Sitting a round out isn't a bet,
 * so don't grade it.
 */
export function gradeBet(
  table: Table,
  seat: number,
  bet: Cents,
  { running, marks }: CountNow,
  betTable: BetTable,
): BetGrade {
  const { smallestBet } = table;
  const count = countToBetBy(table, running);
  const counts =
    betTable.by === 'true'
      ? fairTrueCounts(count, cardsLeft(table), marks)
      : { low: count, high: count };
  const smallestIsRight = stepForCount(betTable, counts.low) === 0;
  const rightFrom =
    stepForCount(betTable, counts.high) > 0
      ? leastRaise(smallestBet, mostToBet(table.seats[seat]!))
      : null;
  return {
    right: (smallestIsRight && bet === smallestBet) || (rightFrom !== null && bet >= rightFrom),
    answer: bet,
    best: bestBet(table, seat, running, betTable),
    counts,
    smallestIsRight,
    rightFrom,
  };
}

export interface InsuranceGrade extends Grade<boolean> {
  /** Taking it and turning it down were both right. */
  eitherIsRight: boolean;
  /** The true counts it was judged by, or null before the count matters. */
  trueCounts: Range | null;
  /** Why it couldn't be taken, whatever the count. Turning it down is right then. */
  notAllowed: Refusal | null;
}

/**
 * Grades the answer of the player who's being asked about insurance. `count` is null before level 8,
 * when taking it is never right.
 */
export function gradeInsurance(
  table: Table,
  take: boolean,
  count: CountNow | null,
): InsuranceGrade {
  const { best: now, fair } = countsToJudgeBy(table, count);
  const best = shouldInsure(table, now);
  const answers = [TAUGHT_NUMBERS, exactNumbers(table.rules)].flatMap((numbers) =>
    [fair?.low ?? null, fair?.high ?? null].map((count) => shouldInsure(table, count, numbers)),
  );
  const eitherIsRight = answers.includes(true) && answers.includes(false);
  return {
    right: eitherIsRight || take === best,
    answer: take,
    best,
    eitherIsRight,
    trueCounts: fair,
    notAllowed: whyNotInsure(table),
  };
}

export interface PlayGrade extends Grade<Play> {
  /** Every right play, the best one first. */
  rightPlays: Play[];
  cards: Card[];
  dealer: Card;
  /** The true counts it was judged by, or null before the count matters. */
  trueCounts: Range | null;
  /**
   * The count-based play for this hand, whether or not the count was high enough for it. Null for
   * every other hand, and before the count matters.
   */
  countPlay: CountPlay | null;
  /** What would have been best if the rules or the player's cash had allowed it. */
  notAllowed: { play: Play; because: Refusal } | null;
}

/**
 * Grades the play of whoever's turn it is. `count` is null before level 8, when only the chart
 * matters.
 *
 * The chart that's taught is always right. So is the published chart for exactly these rules, where
 * it differs, and so are the best numbers for the count-based plays with exactly this many decks. And if two readings of the discard tray put the count on both sides of a count-based
 * play, both plays are right.
 */
export function gradePlay(table: Table, play: Play, count: CountNow | null): PlayGrade {
  const { hand } = whoseTurn(table);
  const dealer = table.dealer.cards[0]!;
  const { best: now, fair } = countsToJudgeBy(table, count);
  const best = bestPlay(table, now);
  const rightPlays = new Set([best]);
  for (const chart of [TAUGHT_CHART, exactChart(table.rules)]) {
    for (const numbers of [TAUGHT_NUMBERS, exactNumbers(table.rules)]) {
      for (const trueCount of fair ? [fair.low, fair.high] : [null]) {
        rightPlays.add(bestPlay(table, trueCount, chart, undefined, numbers));
      }
    }
  }
  const wish = bestPlay(table, now, TAUGHT_CHART, () => true);
  const refusal = whyNot(table, { type: wish, seat: table.turn!.seat });
  return {
    right: rightPlays.has(play),
    answer: play,
    best,
    rightPlays: [...rightPlays],
    cards: [...hand.cards],
    dealer,
    trueCounts: fair,
    countPlay: count && countPlayNow(table),
    notAllowed: refusal && { play: wish, because: refusal },
  };
}

/** The game's own true count, and all the fair ones. */
function countsToJudgeBy(
  table: Table,
  count: CountNow | null,
): { best: number | null; fair: Range | null } {
  if (!count) return { best: null, fair: null };
  const cards = cardsLeft(table);
  return {
    best: trueCount(count.running, cards.inShoe),
    fair: fairTrueCounts(count.running, cards, count.marks),
  };
}
