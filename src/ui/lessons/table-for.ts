import { findLevel, type AnyLevel } from '../../progress/levels.ts';
import type { LessonScript } from './script.ts';

/** The table that a lesson is taught at: the level's own, or the one in Earl's kitchen. */
export function tableFor({ kitchen }: Pick<LessonScript, 'kitchen'>, level: AnyLevel): AnyLevel {
  if (!kitchen) return level;
  const { smallestBet } = kitchen === 'matchsticks' ? findLevel(1) : level;
  return { ...level, place: 'kitchen', money: kitchen, smallestBet };
}
