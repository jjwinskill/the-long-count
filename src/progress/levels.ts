import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS, type BetTable } from '../counting/bets.ts';
import { dollars, type Cents } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import type { PlaysBy } from './advice.ts';
import type { Aid, AidSetting } from './aids.ts';
import type { CheckRules, Judging } from './count-check.ts';

/**
 * Every level of the Story, as docs/game-design.md has them. The table, the report card, the
 * montage and the simulator all go by these, so a number is changed here and nowhere else.
 */

/** Where a level is played. Scenes and sound know these places by the same names. */
export type Place = 'kitchen' | 'club' | 'reno' | 'stripCasino' | 'calloways';

/** How fast the dealer goes. The same names as in `src/table/pace.ts`. */
export type LevelPace = 'tap' | 'slow' | 'medium' | 'brisk' | 'full';

/** Matchsticks aren't money: what's won or lost with them stays in the kitchen. */
export type Money = 'matchsticks' | 'dollars';

/** Some aids are there at first, and on request once the player has seen how they work. */
export type LevelAid = AidSetting | 'always, then on request';

/** The three grades on a report card. */
export const GRADES = ['counts', 'bets', 'plays'] as const;
export type GradeName = (typeof GRADES)[number];

/** The share of answers that has to be right, from 0 to 1. Null where that isn't graded. */
export type PassMarks = Readonly<Record<GradeName, number | null>> & { readonly plays: number };

/**
 * What only the level's own skill gets right. Each has a line of its own on the report card, on top
 * of the three grades: at least one has to have come up, and at least half of them have to be right.
 */
export const SKILL_LINES = [
  'true counts',
  'raised bets',
  // Both of them, or somebody who always says the same would get one of them right.
  'decks left early',
  'decks left late',
  'count-based plays',
  // Standing on 16 against a 10 is most of what the count changes, so somebody who always stands
  // would seem to go by it.
  'other count-based plays',
] as const;
export type SkillLine = (typeof SKILL_LINES)[number];

/** When a level has been played for long enough. It then ends at the next shuffle. */
export interface Length {
  /** The least there has to be of each. Hands are the ones the player has bet on. */
  hands: number;
  checks: number;
  plays: number;
  bets: number;
}

/** A level without its length, which the last night doesn't have. */
export interface AnyLevel {
  level: number;
  /** What it teaches, in a few words. */
  skill: string;
  place: Place;
  rules: Rules;
  money: Money;
  smallestBet: Cents;
  /** The least cash to enter with, and what a restart gives. Nothing for matchsticks. */
  minimumCash: Cents;
  /** Other players, from 0 to 4. */
  others: number;
  pace: LevelPace;
  /** Whether a pit boss is watching, unless the player has switched that off. */
  watched: boolean;
  aids: Readonly<Record<Aid, LevelAid>>;
  /** An aid that isn't there for the whole level is there for this many hands. */
  helpedHands: number;
  /** Null for a level that never asks for the count. */
  checks: CheckRules | null;
  judging: Judging;
  betTable: BetTable;
  playsBy: PlaysBy;
  /** Whether a wrong play is answered right away, and not only on the report card. */
  answersAtOnce: boolean;
  passMarks: PassMarks;
  skillLines: readonly SkillLine[];
  /** This many wrong counts never fail the level, whatever share of them that is. */
  wrongCountsLetThrough: number;
}

export interface Level extends AnyLevel {
  length: Length;
  /**
   * Whether the dealer gets a shoe in which it comes up, when something on its list of skills hasn't
   * after the first hands. By chance alone that can take three times as long: see `next-shoe.ts`.
   */
  picksShoes: boolean;
}

/** Ends when the money's there, and is graded on whatever was played. Session 18 builds it. */
export interface LastNight extends AnyLevel {
  startsWith: Cents;
  goal: Cents;
}

const EVERY_HAND: CheckRules = {
  every: 1,
  atRandom: false,
  beforeShuffle: false,
  trueCount: null,
  decksLeft: null,
};
const FROM_LEVEL_4: CheckRules = { ...EVERY_HAND, beforeShuffle: true };
const FROM_LEVEL_6: CheckRules = { ...FROM_LEVEL_4, atRandom: true, trueCount: 'every chance' };
const FROM_LEVEL_8: CheckRules = {
  ...FROM_LEVEL_6,
  every: 2,
  trueCount: 'in turn',
  decksLeft: 'any time',
};
const FROM_LEVEL_9: CheckRules = { ...FROM_LEVEL_8, every: 5 };

const BY_THE_COUNT: readonly SkillLine[] = [
  'true counts',
  'raised bets',
  'count-based plays',
  'other count-based plays',
];

const ROUGHLY: Judging = { marks: 'whole', within: 1 };
const EXACTLY: Judging = { marks: 'half', within: 0 };

const NO_AIDS: AnyLevel['aids'] = {
  'card values': 'gone',
  'running count': 'gone',
  'true count': 'gone',
  'bet advice': 'gone',
  'play advice': 'gone',
};

const EARLY: Length = { hands: 40, checks: 10, plays: 40, bets: 30 };
const LATER: Length = { ...EARLY, hands: 60 };
/**
 * Of a short level that grades as much as a long one, no more than about a third. With half of it
 * helped, somebody who can't keep the count would pass a second try twice as often.
 */
const A_THIRD = 12;

const kitchen = {
  place: 'kitchen',
  rules: HOT_SPRINGS,
  money: 'matchsticks',
  // Two of them, so that a blackjack pays three.
  smallestBet: dollars(2),
  minimumCash: 0,
  others: 0,
  pace: 'tap',
  watched: false,
  judging: ROUGHLY,
  betTable: RUNNING_COUNT_BETS,
  playsBy: 'chart',
  answersAtOnce: true,
  skillLines: [],
  wrongCountsLetThrough: 0,
  helpedHands: 20,
  picksShoes: false,
} as const satisfies Partial<Level>;

const club = {
  ...kitchen,
  place: 'club',
  // Only on the first night. After that the count is what's being learned, and it needs the quiet.
  answersAtOnce: false,
  money: 'dollars',
  smallestBet: dollars(5),
  pace: 'slow',
} as const satisfies Partial<Level>;

const reno = {
  ...club,
  place: 'reno',
  rules: RENO,
  smallestBet: dollars(25),
  betTable: TRUE_COUNT_BETS,
} as const satisfies Partial<Level>;

const lasVegas = {
  ...reno,
  rules: LAS_VEGAS,
  others: 4,
  pace: 'full',
  watched: true,
  aids: NO_AIDS,
  checks: FROM_LEVEL_9,
  judging: EXACTLY,
  playsBy: 'count-based plays',
  passMarks: { counts: 0.95, bets: 0.95, plays: 0.98 },
} as const satisfies Partial<Level>;

export const LEVELS: readonly Level[] = [
  {
    ...kitchen,
    level: 1,
    length: EARLY,
    skill: 'Basic strategy',
    aids: { ...NO_AIDS, 'play advice': 'always, then on request' },
    checks: null,
    passMarks: { counts: null, bets: null, plays: 0.9 },
  },
  {
    ...kitchen,
    level: 2,
    length: EARLY,
    skill: 'What each card is worth',
    aids: {
      ...NO_AIDS,
      'card values': 'always',
      'running count': 'always',
      'play advice': 'on request',
    },
    checks: EVERY_HAND,
    passMarks: { counts: 0.8, bets: null, plays: 0.9 },
  },
  {
    ...club,
    level: 3,
    length: EARLY,
    skill: 'The running count through a hand',
    answersAtOnce: true,
    minimumCash: dollars(200),
    others: 1,
    aids: {
      ...NO_AIDS,
      'card values': 'always',
      'running count': 'always, then on request',
      'play advice': 'on request',
    },
    checks: EVERY_HAND,
    passMarks: { counts: 0.8, bets: null, plays: 0.9 },
  },
  {
    ...club,
    level: 4,
    length: EARLY,
    skill: 'The running count through the deck',
    minimumCash: dollars(500),
    others: 2,
    aids: { ...NO_AIDS, 'card values': 'on request', 'running count': 'on request' },
    checks: FROM_LEVEL_4,
    passMarks: { counts: 0.9, bets: null, plays: 0.95 },
  },
  {
    ...club,
    level: 5,
    length: EARLY,
    skill: 'Betting with the count',
    minimumCash: dollars(1_000),
    others: 2,
    aids: { ...NO_AIDS, 'running count': 'on request', 'bet advice': 'always' },
    checks: { ...FROM_LEVEL_4, every: 2 },
    passMarks: { counts: 0.9, bets: 0.85, plays: 0.95 },
    skillLines: ['raised bets'],
  },
  {
    ...reno,
    level: 6,
    length: LATER,
    skill: 'The true count',
    minimumCash: dollars(2_000),
    others: 2,
    pace: 'medium',
    aids: { ...NO_AIDS, 'true count': 'always', 'bet advice': 'always' },
    checks: { ...FROM_LEVEL_6, every: 3 },
    passMarks: { counts: 0.9, bets: 0.85, plays: 0.95 },
    skillLines: ['true counts', 'raised bets'],
  },
  {
    ...reno,
    level: 7,
    length: EARLY,
    helpedHands: A_THIRD,
    picksShoes: true,
    skill: 'Judging the decks left',
    minimumCash: dollars(5_000),
    others: 3,
    pace: 'brisk',
    watched: true,
    aids: { ...NO_AIDS, 'true count': 'on request', 'bet advice': 'on request' },
    checks: { ...FROM_LEVEL_6, every: 4, decksLeft: 'early or late' },
    // In so few hands one more slip would pass too often: docs/research/simulation-results.md.
    passMarks: { counts: 0.92, bets: 0.92, plays: 0.95 },
    skillLines: ['true counts', 'raised bets', 'decks left early', 'decks left late'],
  },
  {
    ...reno,
    level: 8,
    // Of 20 counts, 95% leaves room for one wrong one. Of any fewer it would have to be all of them.
    length: { ...EARLY, checks: 20 },
    helpedHands: A_THIRD,
    picksShoes: true,
    skill: 'Plays that change with the count',
    minimumCash: dollars(10_000),
    others: 3,
    pace: 'brisk',
    watched: true,
    aids: { ...NO_AIDS, 'play advice': 'always, then on request' },
    checks: FROM_LEVEL_8,
    judging: EXACTLY,
    playsBy: 'count-based plays',
    passMarks: { counts: 0.95, bets: 0.95, plays: 0.98 },
    skillLines: BY_THE_COUNT,
  },
  {
    ...lasVegas,
    level: 9,
    length: LATER,
    skill: 'Full speed',
    place: 'stripCasino',
    smallestBet: dollars(50),
    minimumCash: dollars(20_000),
    skillLines: BY_THE_COUNT,
    // For the owner to decide: 1 would let one wrong count through. docs/decisions-log.md.
    wrongCountsLetThrough: 0,
  },
];

/** Calloway's casino. Decision 48. */
export const LAST_NIGHT: LastNight = {
  ...lasVegas,
  level: 10,
  skill: 'The last night',
  place: 'calloways',
  smallestBet: dollars(10_000),
  /** What the player brings to Calloway's, before the montage that opens the Finale. */
  minimumCash: dollars(200_000),
  startsWith: dollars(750_000),
  goal: dollars(1_000_000),
};

/**
 * The last level of the finished story. Whoever has passed it comes to a page that says what's next,
 * and their game waits there. It carries on by itself once this is higher, so that's all that has to
 * change when another level gets its lessons and scenes.
 */
export const FINISHED_LEVEL = 8;

/**
 * Whether the table says how many decks are left, along with the true count. It does once dividing by
 * them has been taught, and only until judging them is: from then on, that's what the level asks for.
 */
export function showsDecksLeft({ checks }: Pick<AnyLevel, 'checks'>): boolean {
  return checks !== null && checks.trueCount !== null && checks.decksLeft === null;
}

/** The ones that aren't for matchsticks. */
export const MONEY_LEVELS = LEVELS.filter(({ money }) => money === 'dollars');

export function findLevel(number: number): Level {
  const level = LEVELS.find((one) => one.level === number);
  if (!level) throw new Error(`There's no level ${number}`);
  return level;
}

/** The least cash to enter the level after this one. */
export function nextMinimum({ level }: Pick<Level, 'level'>): Cents {
  return LEVELS.find((next) => next.level === level + 1)?.minimumCash ?? LAST_NIGHT.minimumCash;
}
