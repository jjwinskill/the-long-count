import { dollars, type Cents } from '../../src/engine/money.ts';
import { nextMinimum, type Level } from './levels.ts';

/** The share of answers that were right, from 0 to 1. Bets are null where they aren't graded. */
export interface Shares {
  counts: number;
  bets: number | null;
  plays: number;
}

/** A bare pass: every grade exactly on its line. */
export function barePass({ passMarks }: Level): Shares {
  return passMarks;
}

/** Not a single wrong answer. */
export function topGrades({ passMarks }: Level): Shares {
  return { counts: 1, bets: passMarks.bets === null ? null : 1, plays: 1 };
}

/**
 * What the montage after a passed level pays. A bare pass earns the step from this level's minimum
 * cash to the next one's, and top grades earn twice that. In between it goes by how far each grade
 * is from its pass mark to 100%, averaged over the grades that count at this level.
 */
export function montagePays(level: Level, shares: Shares): Cents {
  const { passMarks } = level;
  const howFar = [
    (shares.counts - passMarks.counts) / (1 - passMarks.counts),
    (shares.plays - passMarks.plays) / (1 - passMarks.plays),
  ];
  if (shares.bets !== null && passMarks.bets !== null) {
    howFar.push((shares.bets - passMarks.bets) / (1 - passMarks.bets));
  }
  const average = howFar.reduce((sum, share) => sum + share, 0) / howFar.length;
  const step = nextMinimum(level) - level.minimumCash;
  const pay = step * (1 + average);
  return pay - (pay % dollars(1));
}

/** The player's cash after the montage. A pass always reaches the next minimum. */
export function cashAfterMontage(level: Level, shares: Shares, cash: Cents): Cents {
  return Math.max(nextMinimum(level), cash + montagePays(level, shares));
}
