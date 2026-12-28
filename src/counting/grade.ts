import { whyNot, whoseTurn, type Refusal } from '../engine/why-not.ts';
import { bestBet, leastRaise, mostToBet, stepForCount, type BetTable } from './bets.ts';
import { exactChart, TAUGHT_CHART } from './chart.ts';
import { countPlayFor, type CountPlay } from './count-plays.ts';
import { bestPlay, shouldInsure } from './strategy.ts';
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
import { points, type Card } from '../engine/card.ts';
import { isSoft, total } from '../engine/hand.ts';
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

/** `within` is how far off a true count may be: 1 through level 7, and 0 after that. */
export function gradeTrueCount(
  answer: number,
  { running, marks }: CountNow,
  cards: CardsLeft,
  within: 0 | 1,
): TrueCountGrade {
  const fair = fairTrueCounts(running, cards, marks);
  const rightAnswers = { low: fair.low - within, high: fair.high + within };
  return {
    right: Number.isInteger(answer) && rightAnswers.low <= answer && answer <= rightAnswers.high,
    answer,
    best: trueCount(running, cards.inShoe),
    rightAnswers,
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
 * Grades the bet a seat is about to make, or has just made, for the next round. Sitting a round out
 * isn't a bet, so don't grade it.
 */
export function gradeBet(
  table: Table,
  seat: number,
  bet: Cents,
  { running, marks }: CountNow,
  betTable: BetTable,
): BetGrade {
  const { smallestBet } = table;
  const cards = cardsLeft(table);
  const most = mostToBet(table.seats[seat]!);
  const byTrueCount = betTable.by === 'true';
  const counts = byTrueCount
    ? fairTrueCounts(running, cards, marks)
    : { low: running, high: running };
  const smallestIsRight = stepForCount(betTable, counts.low) === 0;
  const rightFrom = stepForCount(betTable, counts.high) > 0 ? leastRaise(smallestBet, most) : null;
  return {
    right: (smallestIsRight && bet === smallestBet) || (rightFrom !== null && bet >= rightFrom),
    answer: bet,
    best: bestBet(
      betTable,
      byTrueCount ? trueCount(running, cards.inShoe) : running,
      smallestBet,
      most,
    ),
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
}

/** `count` is null before level 8, when insurance is never right. */
export function gradeInsurance(
  table: Table,
  take: boolean,
  count: CountNow | null,
): InsuranceGrade {
  const { best, fair } = countsToJudgeBy(table, count);
  const eitherIsRight = shouldInsure(fair?.low ?? null) !== shouldInsure(fair?.high ?? null);
  return {
    right: eitherIsRight || take === shouldInsure(best),
    answer: take,
    best: shouldInsure(best),
    eitherIsRight,
    trueCounts: fair,
  };
}

export interface PlayGrade extends Grade<Play> {
  /** Every right play, the best one first. */
  rightPlays: Play[];
  cards: Card[];
  dealer: Card;
  /** The true counts it was judged by, or null before the count matters. */
  trueCounts: Range | null;
  /** The count-based play for this hand, whether or not the count was high enough for it. */
  countPlay: CountPlay | null;
  /** What would have been best if the rules or the player's cash had allowed it. */
  notAllowed: { play: Play; because: Refusal } | null;
}

/**
 * Grades the play of whoever's turn it is. `count` is null before level 8, when only the chart
 * matters.
 *
 * The chart that's taught is always right. So is the published chart for exactly these rules, where
 * it differs. And if two readings of the discard tray put the count on both sides of a count-based
 * play, both plays are right.
 */
export function gradePlay(table: Table, play: Play, count: CountNow | null): PlayGrade {
  const { hand } = whoseTurn(table);
  const dealer = table.dealer.cards[0]!;
  const { best: now, fair } = countsToJudgeBy(table, count);
  const best = bestPlay(table, now);
  const rightPlays = new Set([best]);
  for (const chart of [TAUGHT_CHART, exactChart(table.rules)]) {
    for (const trueCount of fair ? [fair.low, fair.high] : [null]) {
      rightPlays.add(bestPlay(table, trueCount, chart));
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
    countPlay:
      count && !isSoft(hand.cards)
        ? (countPlayFor(total(hand.cards), points(dealer)) ?? null)
        : null,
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
