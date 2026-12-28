import { gradeInsurance, gradePlay, type CountNow } from '../counting/grade.ts';
import { bestPlay, countPlayNow, shouldInsure } from '../counting/strategy.ts';
import { cardsLeft, trueCount } from '../counting/true-count.ts';
import type { CountPlay } from '../counting/count-plays.ts';
import type { Play } from '../engine/events.ts';
import type { Table } from '../engine/table.ts';
import type { Judging } from './count-check.ts';

/**
 * Which hands play advice is for:
 * - `'chart'`: every hand, by the chart alone, before the count matters.
 * - `'count-based plays'`: only the five plays that depend on the count, as in level 8.
 * - `'chart and count'`: every hand, by both.
 */
export type PlaysBy = 'chart' | 'count-based plays' | 'chart and count';

export interface PlayAdvice {
  best: Play;
  /** Others that are just as right, where two charts or two readings of the tray disagree. */
  alsoRight: Play[];
  /** The count-based play it comes from, when it's one of those. */
  countPlay: CountPlay | null;
}

export interface InsuranceAdvice {
  best: boolean;
  eitherIsRight: boolean;
}

/** What plays and insurance are judged by: the count, or null before that has been taught. */
export function countForPlays(
  playsBy: PlaysBy,
  running: number,
  { marks }: Judging,
): CountNow | null {
  return playsBy === 'chart' ? null : { running, marks };
}

/** Only for when `table.waitingFor` is `'play'`. Null for a hand that the advice isn't for. */
export function adviseOnPlay(
  table: Table,
  running: number,
  playsBy: PlaysBy,
  judging: Judging,
): PlayAdvice | null {
  const count = countForPlays(playsBy, running, judging);
  const countPlay = count && countPlayNow(table);
  if (playsBy === 'count-based plays' && !countPlay) return null;
  const best = bestPlay(table, count && trueCount(running, cardsLeft(table).inShoe));
  const { rightPlays } = gradePlay(table, best, count);
  return { best, alsoRight: rightPlays.filter((play) => play !== best), countPlay };
}

/** Only for when `table.waitingFor` is `'insurance'`. */
export function adviseOnInsurance(
  table: Table,
  running: number,
  playsBy: PlaysBy,
  judging: Judging,
): InsuranceAdvice {
  const count = countForPlays(playsBy, running, judging);
  const best = shouldInsure(table, count && trueCount(running, cardsLeft(table).inShoe));
  return { best, eitherIsRight: gradeInsurance(table, best, count).eitherIsRight };
}
