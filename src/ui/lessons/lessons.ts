/// <reference types="vite/client" />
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
