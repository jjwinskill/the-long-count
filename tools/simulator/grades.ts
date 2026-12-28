import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS } from '../../src/counting/bets.ts';
import {
  gradeBet,
  gradeInsurance,
  gradePlay,
  gradeRunningCount,
  gradeTrueCount,
  type CountNow,
} from '../../src/counting/grade.ts';
import { cardsLeft } from '../../src/counting/true-count.ts';
import { PLAYER, type SimulatedGame, type Watch } from './game.ts';
import { findLevel } from './levels.ts';
import { sum } from './statistics.ts';
import type { Shares } from './montage.ts';

export interface Tally {
  right: number;
  asked: number;
}

/** A report card before it's added up. */
export interface Grades {
  runningCounts: Tally;
  trueCounts: Tally;
  bets: Tally;
  plays: Tally;
  insurance: Tally;
}

/**
 * Asks and grades a simulated player as a level does, with the game's own grading.
 *
 * Count checks come as often as the design says. From level 6 it's the true count whenever dividing
 * by the decks left changes the answer, and the running count whenever it doesn't. After a wrong
 * answer the player has seen the cards again, and carries on from the right count.
 */
export function gradeAll(number: number): { watch: Watch; grades: Grades } {
  const { countCheckEvery } = findLevel(number);
  const none = (): Tally => ({ right: 0, asked: 0 });
  const grades: Grades = {
    runningCounts: none(),
    trueCounts: none(),
    bets: none(),
    plays: none(),
    insurance: none(),
  };
  const marks = number < 8 ? 'whole' : 'half';
  const within = number < 8 ? 1 : 0;
  const betTable = number === 5 ? RUNNING_COUNT_BETS : TRUE_COUNT_BETS;
  const forPlays = (running: number): CountNow | null => (number < 8 ? null : { running, marks });
  const add = (tally: Tally, { right }: { right: boolean }) => {
    tally.asked += 1;
    if (right) tally.right += 1;
  };

  const askForCount = (game: SimulatedGame) => {
    const { table, running, thinks, thinksTrue } = game;
    const gradeTrue = (answer: number) =>
      gradeTrueCount(answer, { running, marks }, cardsLeft(table), within);
    if (number >= 6 && !gradeTrue(running).right) add(grades.trueCounts, gradeTrue(thinksTrue));
    else add(grades.runningCounts, gradeRunningCount(thinks, running));
    game.thinks = running;
  };

  let hands = 0;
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
    roundOver: (game) => {
      hands += 1;
      const beforeShuffle = number >= 4 && game.table.waitingFor === 'shuffle';
      if (hands % countCheckEvery === 0 || beforeShuffle) askForCount(game);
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
  const sharesOf = (some: readonly Grades[]): Shares => ({
    // On a short night nothing may have been asked. Then nothing was wrong either.
    counts: shareRight(some.flatMap((card) => [card.runningCounts, card.trueCounts])) ?? 1,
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
