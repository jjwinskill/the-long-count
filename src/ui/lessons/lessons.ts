/// <reference types="vite/client" />
import { findLevel, type AnyLevel } from '../../progress/levels.ts';
import type { LessonScript } from './script.ts';

/**
 * Every lesson in the game, by name. A file in `scripts/` is a lesson, and its name is the lesson's:
 * there's no list to add it to, so none can be left out of the checks either.
 */
export const LESSONS: ReadonlyMap<string, LessonScript> = new Map(
  Object.entries(
    import.meta.glob<LessonScript>('./scripts/*.ts', { eager: true, import: 'default' }),
  ).map(([file, script]) => [file.slice('./scripts/'.length, -'.ts'.length), script]),
);

/** The table that a lesson is taught at: the level's own, or the one in Earl's kitchen. */
export function tableFor({ kitchen }: Pick<LessonScript, 'kitchen'>, level: AnyLevel): AnyLevel {
  if (!kitchen) return level;
  const { smallestBet } = kitchen === 'matchsticks' ? findLevel(1) : level;
  return { ...level, place: 'kitchen', money: kitchen, smallestBet };
}
