import type { AnyLevel, LevelPace } from './levels.ts';
import type { Note } from './note.ts';

/**
 * Right count checks one after another, and what they do to the dealer. Three in a row make the
 * dealer one speed faster, and a wrong one slows them down by one, but never below the speed that
 * the level begins at. Plain data, to be saved with the game.
 */
export interface Streak {
  /** How many counts in a row have been right. */
  inARow: number;
  /** How many speeds faster the dealer is than the level begins. */
  faster: number;
  /** What the last answer did to that. */
  changed: 'faster' | 'slower' | null;
}

/** This many right ones in a row for each speed. */
export const RIGHT_FOR_A_SPEED = 3;

/** From slow to full. Where every card waits for a tap there's no speed to change. */
const SPEEDS: readonly LevelPace[] = ['slow', 'medium', 'brisk', 'full'];

export const newStreak = (): Streak => ({ inARow: 0, faster: 0, changed: null });

/** How many speeds there are above the one that a level begins at. */
const above = (pace: LevelPace) => (pace === 'tap' ? 0 : SPEEDS.length - 1 - SPEEDS.indexOf(pace));

/** One more answer to a count check. */
export function noteCount(
  streak: Streak,
  { pace }: Pick<AnyLevel, 'pace'>,
  { grade: { right }, aided }: Extract<Note, { type: 'count-check' }>,
): void {
  streak.changed = null;
  if (!right) {
    streak.inARow = 0;
    if (streak.faster === 0) return;
    streak.faster -= 1;
    streak.changed = 'slower';
    return;
  }
  // Somebody who asked what the count was hasn't shown anything by giving it.
  if (aided === 'asked for') return;
  streak.inARow += 1;
  if (streak.inARow % RIGHT_FOR_A_SPEED > 0 || streak.faster >= above(pace)) return;
  streak.faster += 1;
  streak.changed = 'faster';
}

/** How fast the dealer goes now, at a level that begins at this speed. */
export function paceAfter({ pace }: Pick<AnyLevel, 'pace'>, { faster }: Streak): LevelPace {
  return pace === 'tap'
    ? pace
    : SPEEDS[Math.min(SPEEDS.indexOf(pace) + faster, SPEEDS.length - 1)]!;
}
