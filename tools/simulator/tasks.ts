import { trueCount } from '../../src/counting/true-count.ts';
import { ENDLESS, SimulatedGame, type Setting, type Watch } from './game.ts';
import { gradeAll, gradesOf, type Grades } from './grades.ts';
import { findLevel, LEVELS } from './levels.ts';
import { barePass, cashAfterMontage, topGrades } from './montage.ts';
import { taughtBy, type Skill } from './player.ts';
import { playVisits } from './visit.ts';
import { seededRandom, type RandomSource } from '../../src/engine/shuffle.ts';
import type { Cents } from '../../src/engine/money.ts';

/**
 * The pieces of work that get spread over the processor cores. Each gives the same answer whenever
 * and wherever it's run, because everything it depends on is in its options.
 */
export const TASKS = { playRounds, playTries, playGraded, playClimbs, playVisits };

export type TaskName = keyof typeof TASKS;
export type Options<Name extends TaskName> = Parameters<(typeof TASKS)[Name]>[0];
export type Result<Name extends TaskName> = ReturnType<(typeof TASKS)[Name]>;

export interface RoundsOptions {
  setting: Setting;
  skill: Skill;
  rounds: number;
  seed: number;
  /** Also adds everything up for each count at the start of the round. */
  byCount?: 'running' | 'true';
}

/** Money is in smallest bets. */
export interface Sums {
  rounds: number;
  /** First bets only, without doubles and splits. */
  bet: number;
  won: number;
  /** Each round's result squared, then added up. */
  squared: number;
}

export interface Rounds extends Sums {
  shuffles: number;
  byCount: Record<number, Sums>;
}

/** Counts further out than this are put together with it. */
export const FURTHEST_COUNT = 8;

/** Many rounds for a player who can't run out of money. */
export function playRounds({ setting, skill, rounds, seed, byCount }: RoundsOptions): Rounds {
  const game = new SimulatedGame(setting, skill, ENDLESS, seed);
  const all = noSums();
  const counts: Record<number, Sums> = {};
  let atThisCount = all;
  const watch: Watch = {
    bet: ({ table, running }) => {
      const count =
        byCount === 'running' ? running : trueCount(running, table.shoe.length - table.next);
      const near = Math.max(-FURTHEST_COUNT, Math.min(FURTHEST_COUNT, count));
      atThisCount = counts[near] ??= noSums();
    },
  };
  for (let round = 0; round < rounds; round++) {
    const before = game.seat.cash;
    const bet = game.playRound(byCount && watch) / setting.smallestBet;
    const won = (game.seat.cash - before) / setting.smallestBet;
    add(all, bet, won);
    if (byCount) add(atThisCount, bet, won);
  }
  return { ...all, shuffles: game.shuffles, byCount: counts };
}

function noSums(): Sums {
  return { rounds: 0, bet: 0, won: 0, squared: 0 };
}

function add(sums: Sums, bet: number, won: number): void {
  sums.rounds += 1;
  sums.bet += bet;
  sums.won += won;
  sums.squared += won * won;
}

export interface TriesOptions {
  setting: Setting;
  skill: Skill;
  /** What every try starts with. */
  cash: Cents;
  /** Stops as soon as the player has this much. */
  goal?: Cents;
  /** Stops after this many rounds. */
  mostRounds: number;
  /** Also grades every answer as this level would, however few there are. */
  gradedAs?: number;
  tries: number;
  seed: number;
}

/** One entry for each try, in order. */
export interface Tries {
  cash: Cents[];
  rounds: number[];
  /** Whether the grades passed. Empty when they weren't asked for. */
  passed: boolean[];
}

/**
 * The same evening over and over, each from a new shoe. A try ends when the player has the money,
 * can't make the smallest bet, or has played long enough.
 */
export function playTries(options: TriesOptions): Tries {
  const { setting, skill, cash, goal = Infinity, mostRounds, gradedAs, tries, seed } = options;
  const ends: Tries = { cash: [], rounds: [], passed: [] };
  for (let one = 0; one < tries; one++) {
    const game = new SimulatedGame(setting, skill, cash, seed + one);
    const card = gradedAs === undefined ? null : gradeAll(gradedAs, moments(seed + one));
    let rounds = 0;
    while (rounds < mostRounds && !game.broke && game.seat.cash < goal) {
      game.playRound(card?.watch);
      rounds += 1;
    }
    if (card) ends.passed.push(gradesOf(gradedAs!, [card.grades]).passed === 1);
    ends.cash.push(game.seat.cash);
    ends.rounds.push(rounds);
  }
  return ends;
}

/** The moments of the count checks, by numbers that no game takes its cards or its slips from. */
function moments(seed: number): RandomSource {
  return seededRandom(-1 - seed);
}

export interface GradedOptions {
  level: number;
  skill: Skill;
  tries: number;
  seed: number;
}

/** The report card of each try at a level, in order. */
export function playGraded({ level: number, skill, tries, seed }: GradedOptions): Grades[] {
  const level = findLevel(number);
  return Array.from({ length: tries }, (_, one) => {
    const game = new SimulatedGame(level, skill, ENDLESS, seed + one);
    const { watch, grades } = gradeAll(number, moments(seed + one));
    for (let round = 0; round < level.hands; round++) game.playRound(watch);
    return grades;
  });
}

export interface ClimbsOptions {
  /** What the report card says after every level. */
  grades: 'bare pass' | 'top grades';
  tries: number;
  seed: number;
}

export interface Climb {
  /** Cash on entering each level after the first, and Calloway's last, after each montage. */
  arrivesWith: Cents[];
  /** The levels where the player went broke at the table. */
  wentBroke: number[];
}

/** Each level takes its seeds from here on, so that no two games in a study share one. */
export const MOST_CLIMBS = 100_000;

/** The whole way from level 3 to Calloway's, with real luck at the tables. */
export function playClimbs({ grades, tries, seed }: ClimbsOptions): Climb[] {
  const shares = grades === 'bare pass' ? barePass : topGrades;
  return Array.from({ length: tries }, (_, one) => {
    const climb: Climb = { arrivesWith: [], wentBroke: [] };
    let cash = LEVELS[0]!.minimumCash;
    LEVELS.forEach((level, index) => {
      const ownSeed = seed + one + index * MOST_CLIMBS;
      const game = new SimulatedGame(level, taughtBy(level.level), cash, ownSeed);
      for (let round = 0; round < level.hands && !game.broke; round++) game.playRound();
      if (game.broke) climb.wentBroke.push(level.level);
      cash = cashAfterMontage(level, shares(level), game.seat.cash);
      climb.arrivesWith.push(cash);
    });
    return climb;
  });
}
