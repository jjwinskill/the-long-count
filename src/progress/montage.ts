import { dollars, type Cents } from '../engine/money.ts';
import { GRADES, nextMinimum, type GradeName, type Level } from './levels.ts';

/** The share of answers that were right, from 0 to 1. Null where the level has no such grade. */
export type Shares = Readonly<Record<GradeName, number | null>>;

/** A bare pass: every grade exactly on its line. */
export function barePass({ passMarks }: Level): Shares {
  return passMarks;
}

/** Not a single wrong answer. */
export function topGrades({ passMarks }: Level): Shares {
  const top = GRADES.map((grade) => [grade, passMarks[grade] === null ? null : 1]);
  return Object.fromEntries(top) as Record<GradeName, number | null>;
}

/**
 * What the montage after a passed level pays. A bare pass earns the step from this level's minimum
 * cash to the next one's, and top grades earn twice that. In between it goes by how far each grade
 * is from its pass mark to 100%, averaged over the grades that count at this level. Nobody pays
 * for matchsticks.
 */
export function montagePays(level: Level, shares: Shares): Cents {
  if (level.money === 'matchsticks') return 0;
  const howFar = GRADES.flatMap((grade) => {
    const [mark, share] = [level.passMarks[grade], shares[grade]];
    // A wrong count that was let through can leave a grade below its line, and it's still a pass.
    return mark === null || share === null ? [] : [Math.max(0, (share - mark) / (1 - mark))];
  });
  const average = howFar.reduce((sum, share) => sum + share, 0) / howFar.length;
  const step = nextMinimum(level) - level.minimumCash;
  const pay = Math.round(step * (1 + average));
  return pay - (pay % dollars(1));
}

/** The player's cash after the montage. A pass always reaches the next minimum. */
export function cashAfterMontage(level: Level, shares: Shares, cash: Cents): Cents {
  return Math.max(nextMinimum(level), cash + montagePays(level, shares));
}
