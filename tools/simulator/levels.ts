import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../src/engine/rules.ts';
import { dollars, type Cents } from '../../src/engine/money.ts';
import type { Setting } from './game.ts';

/**
 * The levels as docs/game-design.md has them, for the simulator. Session 8 builds the real ones in
 * `src/progress/`. Once those are there, the simulator should use them instead of this copy.
 */
export interface Level extends Setting {
  level: number;
  /** The least cash to enter with, and what a restart gives. */
  minimumCash: Cents;
  /** About how many hands it lasts. */
  hands: number;
  /** The count is asked for after one hand in this many, and always before a shuffle from level 4. */
  countCheckEvery: number;
  /** The share of answers that has to be right. Null where that isn't graded. */
  passMarks: { counts: number; bets: number | null; plays: number };
}

const hotSprings = { rules: HOT_SPRINGS, smallestBet: dollars(5), hands: 40 };
const reno = { rules: RENO, smallestBet: dollars(25), hands: 60 };

/** Levels 1 and 2 are played for matchsticks, so they aren't here. */
export const LEVELS: readonly Level[] = [
  {
    ...hotSprings,
    level: 3,
    others: 1,
    minimumCash: dollars(200),
    countCheckEvery: 1,
    passMarks: { counts: 0.8, bets: null, plays: 0.9 },
  },
  {
    ...hotSprings,
    level: 4,
    others: 2,
    minimumCash: dollars(500),
    countCheckEvery: 1,
    passMarks: { counts: 0.9, bets: null, plays: 0.95 },
  },
  {
    ...hotSprings,
    level: 5,
    others: 2,
    minimumCash: dollars(1_000),
    countCheckEvery: 2,
    passMarks: { counts: 0.9, bets: 0.85, plays: 0.95 },
  },
  {
    ...reno,
    level: 6,
    others: 2,
    minimumCash: dollars(2_000),
    countCheckEvery: 3,
    passMarks: { counts: 0.9, bets: 0.85, plays: 0.95 },
  },
  {
    ...reno,
    level: 7,
    others: 3,
    minimumCash: dollars(5_000),
    countCheckEvery: 4,
    passMarks: { counts: 0.9, bets: 0.85, plays: 0.95 },
  },
  {
    ...reno,
    level: 8,
    others: 3,
    minimumCash: dollars(10_000),
    countCheckEvery: 4,
    passMarks: { counts: 0.95, bets: 0.95, plays: 0.98 },
  },
  {
    level: 9,
    rules: LAS_VEGAS,
    smallestBet: dollars(50),
    others: 4,
    minimumCash: dollars(20_000),
    hands: 60,
    countCheckEvery: 5,
    passMarks: { counts: 0.95, bets: 0.95, plays: 0.98 },
  },
];

export function findLevel(number: number): Level {
  const level = LEVELS.find((one) => one.level === number);
  if (!level) throw new Error(`There's no level ${number} played for money`);
  return level;
}

/** The last night, at Calloway's casino. Decision 48. */
export const LAST_NIGHT = {
  rules: LAS_VEGAS,
  smallestBet: dollars(10_000),
  others: 4,
  /** What the player brings to Calloway's, before the montage that opens the Finale. */
  minimumCash: dollars(200_000),
  startsWith: dollars(750_000),
  goal: dollars(1_000_000),
} as const;

/** The least cash to enter the level after this one. */
export function nextMinimum({ level }: Level): Cents {
  return LEVELS.find((next) => next.level === level + 1)?.minimumCash ?? LAST_NIGHT.minimumCash;
}
