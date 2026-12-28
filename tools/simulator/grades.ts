import {
  gradeBet,
  gradeInsurance,
  gradePlay,
  gradeRunningCount,
} from '../../src/counting/grade.ts';
import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS } from '../../src/counting/bets.ts';
import { PLAYER, type Watch } from './game.ts';
import { findLevel } from './levels.ts';
import { sum } from './statistics.ts';
import type { Shares } from './montage.ts';
import type { CountNow } from '../../src/counting/grade.ts';

export interface Tally {
  right: number;
  asked: number;
}

/** A report card's three grades, and insurance by itself. */
export interface Grades {
  counts: Tally;
  bets: Tally;
  plays: Tally;
  insurance: Tally;
}

/**
 * Grades every answer a simulated player gives, with the game's own grading, as a level would. The
 * running count is asked for before every bet, which is more often than the game asks. Bets aren't
 * graded before level 5.
 */
export function gradeAll(level: number): { watch: Watch; grades: Grades } {
  const none = (): Tally => ({ right: 0, asked: 0 });
  const grades = { counts: none(), bets: none(), plays: none(), insurance: none() };
  const marks = level < 8 ? 'whole' : 'half';
  const betTable = level === 5 ? RUNNING_COUNT_BETS : TRUE_COUNT_BETS;
  const forPlays = (running: number): CountNow | null => (level < 8 ? null : { running, marks });
  const add = (tally: Tally, { right }: { right: boolean }) => {
    tally.asked += 1;
    if (right) tally.right += 1;
  };
  const watch: Watch = {
    bet: ({ table, running, thinks }, bet) => {
      add(grades.counts, gradeRunningCount(thinks, running));
      if (level < 5) return;
      add(grades.bets, gradeBet(table, PLAYER, bet, { running, marks }, betTable));
    },
    insurance: ({ table, running }, take) => {
      add(grades.insurance, gradeInsurance(table, take, forPlays(running)));
    },
    play: ({ table, running }, play) => {
      add(grades.plays, gradePlay(table, play, forPlays(running)));
    },
  };
  return { watch, grades };
}

/** The share of all answers that were right, and how many of these report cards pass the level. */
export function gradesOf(
  number: number,
  cards: readonly Grades[],
): { shares: Shares; passed: number } {
  const { passMarks } = findLevel(number);
  const shareOf = (some: readonly Grades[], which: 'counts' | 'bets' | 'plays') =>
    sum(some.map((card) => card[which].right)) / sum(some.map((card) => card[which].asked));
  const sharesOf = (some: readonly Grades[]): Shares => ({
    counts: shareOf(some, 'counts'),
    bets: passMarks.bets === null ? null : shareOf(some, 'bets'),
    plays: shareOf(some, 'plays'),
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
