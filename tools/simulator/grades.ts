import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS } from '../../src/counting/bets.ts';
import { gradeBet, gradeInsurance, gradePlay, type CountNow } from '../../src/counting/grade.ts';
import { cardsLeft } from '../../src/counting/true-count.ts';
import {
  answerCheck,
  checksAt,
  judgingAt,
  newChecks,
  questionAfterHand,
  type BetweenHands,
  type Question,
} from '../../src/progress/count-check.ts';
import { PLAYER, type SimulatedGame, type Watch } from './game.ts';
import { findLevel } from './levels.ts';
import { sum } from './statistics.ts';
import type { RandomSource } from '../../src/engine/shuffle.ts';
import type { Shares } from './montage.ts';

export interface Tally {
  right: number;
  asked: number;
}

/** A report card before it's added up. */
export interface Grades {
  runningCounts: Tally;
  trueCounts: Tally;
  decksLeft: Tally;
  bets: Tally;
  plays: Tally;
  insurance: Tally;
}

const TALLIES = {
  'running count': 'runningCounts',
  'true count': 'trueCounts',
  'decks left': 'decksLeft',
} as const satisfies Record<Question, keyof Grades>;

/**
 * Asks and grades a simulated player as a level does, with the game's own count checks and its own
 * grading. After a wrong count the player has seen the cards again, and carries on from the right
 * one. `random` picks the moments of the checks, and nothing else.
 */
export function gradeAll(number: number, random: RandomSource): { watch: Watch; grades: Grades } {
  const none = (): Tally => ({ right: 0, asked: 0 });
  const grades: Grades = {
    runningCounts: none(),
    trueCounts: none(),
    decksLeft: none(),
    bets: none(),
    plays: none(),
    insurance: none(),
  };
  const rules = checksAt(number)!;
  const judging = judgingAt(number);
  const { marks } = judging;
  const checks = newChecks(rules, random);
  const betTable = number === 5 ? RUNNING_COUNT_BETS : TRUE_COUNT_BETS;
  const forPlays = (running: number): CountNow | null => (number < 8 ? null : { running, marks });
  const add = (tally: Tally, { right }: { right: boolean }) => {
    tally.asked += 1;
    if (right) tally.right += 1;
  };

  const roundOver = (game: SimulatedGame) => {
    const { table, running, thinks, thinksTrue, thinksDecks } = game;
    const now: BetweenHands = {
      // The cards themselves are only for the replay, which nobody here looks at.
      count: { running, cardsLeft: table.shoe.length - table.next, seen: [] },
      cards: cardsLeft(table),
      shuffleDue: table.waitingFor === 'shuffle',
      judging,
    };
    const question = questionAfterHand(checks, rules, now, random);
    if (!question) return;
    const answers: Record<Question, number> = {
      'running count': thinks,
      'true count': thinksTrue,
      'decks left': thinksDecks,
    };
    const { grade, again } = answerCheck(checks, question, answers[question], now);
    add(grades[TALLIES[question]], grade);
    if (again) game.thinks = running;
  };

  const watch: Watch = {
    bet: ({ table, running }, bet) => {
      if (number < 5) return;
      add(grades.bets, gradeBet(table, PLAYER, bet, { running, marks }, betTable));
    },
    insurance: ({ table, running }, take) => {
      add(grades.insurance, gradeInsurance(table, take, forPlays(running)));
    },
    play: ({ table, running }, play) => {
      add(grades.plays, gradePlay(table, play, forPlays(running)));
    },
    roundOver,
  };
  return { watch, grades };
}

/** The share of all answers that were right, and how many of these report cards pass the level. */
export function gradesOf(
  number: number,
  cards: readonly Grades[],
): { shares: Shares; passed: number } {
  const { passMarks } = findLevel(number);
  const sharesOf = (some: readonly Grades[]): Shares => ({
    // On a short night nothing may have been asked. Then nothing was wrong either.
    counts:
      shareRight(some.flatMap((card) => [card.runningCounts, card.trueCounts, card.decksLeft])) ??
      1,
    bets: shareRight(some.map((card) => card.bets)),
    // Insurance is one of the plays that depend on the count.
    plays: shareRight(some.flatMap((card) => [card.plays, card.insurance])) ?? 1,
  });
  const passes = ({ counts, bets, plays }: Shares) =>
    counts >= passMarks.counts &&
    plays >= passMarks.plays &&
    (bets === null || passMarks.bets === null || bets >= passMarks.bets);
  return {
    shares: sharesOf(cards),
    passed: cards.filter((card) => passes(sharesOf([card]))).length,
  };
}

/** Null when nothing was asked. */
export function shareRight(tallies: readonly Tally[]): number | null {
  const asked = sum(tallies.map((tally) => tally.asked));
  return asked === 0 ? null : sum(tallies.map(({ right }) => right)) / asked;
}
