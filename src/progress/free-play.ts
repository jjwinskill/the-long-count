import { betTableFor, type BetTable } from '../counting/bets.ts';
import { dollars, type Cents } from '../engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import type { Heat } from '../heat/heat.ts';
import type { PlaysBy } from './advice.ts';
import type { Aid, Aids } from './aids.ts';
import type { CheckRules, Judging } from './count-check.ts';
import { findLevel, type Place } from './levels.ts';
import type { Note } from './note.ts';
import type { Upgrade } from './save.ts';

/**
 * Free Play: a table of the player's own, and how they've done at such tables. It has nothing to do
 * with the Story, and it's kept in a place of its own, so neither can change the other.
 */

/** The rules that differ from town to town, besides how many decks there are. */
export type OwnRules = Omit<Rules, 'decks' | 'dealtBeforeShuffle'>;

export const TOWNS = ['hot springs', 'reno', 'las vegas'] as const;
export type Town = (typeof TOWNS)[number];
/** Whose rules a table has. */
export const RULES_FROM = [...TOWNS, 'own'] as const;
export type RulesFrom = (typeof RULES_FROM)[number];

export const TOWN_RULES: Readonly<Record<Town, Rules>> = {
  'hot springs': HOT_SPRINGS,
  reno: RENO,
  'las vegas': LAS_VEGAS,
};

/** How often the count is asked for. */
export const ASKS = ['never', 'every hand', 'every other hand', 'now and then'] as const;
export type Asks = (typeof ASKS)[number];

export const DECKS = [1, 2, 4, 6] as const satisfies readonly Rules['decks'][];
export const OTHERS = [0, 1, 2, 3, 4] as const;
export const SMALLEST_BETS = [dollars(5), dollars(25), dollars(100)] as const;

/** What the player sits down with, and takes again when it's gone, in smallest bets. */
export const CHIPS_TO_BEGIN = 100;

/** A table as the player has chosen it. The dealing speed and the pit boss are settings of theirs. */
export interface TableChoice {
  readonly decks: Rules['decks'];
  /** Other players, from 0 to 4. */
  readonly others: number;
  readonly rulesFrom: RulesFrom;
  /** Only used when they're the player's own, and kept for the next time when they aren't. */
  readonly own: OwnRules;
  readonly smallestBet: Cents;
  readonly aids: Aids;
  readonly asks: Asks;
}

/**
 * A good table for somebody who only wants to play. In Las Vegas any first two cards can be doubled
 * and split hands too, which is what most people know. The count is there to look at, and nobody
 * asks for it.
 */
export const USUAL_TABLE: TableChoice = {
  decks: LAS_VEGAS.decks,
  others: 2,
  rulesFrom: 'las vegas',
  own: ownOf(LAS_VEGAS),
  smallestBet: dollars(25),
  aids: {
    'card values': 'always',
    'running count': 'always',
    'true count': 'on request',
    'bet advice': 'on request',
    'play advice': 'on request',
  },
  asks: 'never',
};

function ownOf({ dealerHitsSoft17, doubleOn, doubleAfterSplit, blackjackPays }: Rules): OwnRules {
  return { dealerHitsSoft17, doubleOn, doubleAfterSplit, blackjackPays };
}

/** The rules the engine plays this table by. */
export function rulesOf({ decks, rulesFrom, own }: TableChoice): Rules {
  const rules = rulesFrom === 'own' ? own : ownOf(TOWN_RULES[rulesFrom]);
  return { ...rules, decks, dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[decks] };
}

/** Another town's rules come with its number of decks, which can then be changed. */
export function withRulesFrom(choice: TableChoice, rulesFrom: RulesFrom): TableChoice {
  if (rulesFrom !== 'own') return { ...choice, rulesFrom, decks: TOWN_RULES[rulesFrom].decks };
  // The player's own begin as whatever they were looking at.
  return { ...choice, rulesFrom, own: ownOf(rulesOf(choice)) };
}

/** Where a table is: its room, its music and its pit boss. */
export function placeOf({ decks, rulesFrom }: TableChoice): Place {
  if (rulesFrom === 'own') return decks === 1 ? 'club' : decks === 2 ? 'reno' : 'stripCasino';
  return ({ 'hot springs': 'club', reno: 'reno', 'las vegas': 'stripCasino' } as const)[rulesFrom];
}

const EXACTLY = findLevel(8);

const CHECKS: Readonly<Record<Asks, CheckRules | null>> = {
  never: null,
  'every hand': { ...EXACTLY.checks!, every: 1, atRandom: false },
  'every other hand': { ...EXACTLY.checks!, every: 2, atRandom: false },
  'now and then': { ...EXACTLY.checks!, every: 4 },
};

/** How often the count is asked for at a table with at least two decks, and what is asked. */
export function checksFor(asks: Asks, decks: Rules['decks']): CheckRules | null {
  const checks = CHECKS[asks];
  // With one deck the bets go by the running count, as in Hot Springs, so that's all that's asked.
  return checks && decks === 1 ? { ...checks, trueCount: null, decksLeft: null } : checks;
}

/** What answers are judged by at a table: the same as in the Story once everything has been taught. */
export function judgedBy(choice: TableChoice): {
  judging: Judging;
  betTable: BetTable;
  playsBy: PlaysBy;
} {
  return {
    judging: EXACTLY.judging,
    betTable: betTableFor(rulesOf(choice)),
    playsBy: 'chart and count',
  };
}

/** Right answers out of all there were. */
export interface Share {
  right: number;
  asked: number;
}

/** Answers of one kind. The ones that had help are counted apart, so that they never look like skill. */
export interface Answers {
  alone: Share;
  helped: Share;
}

export const ANSWERS = ['counts', 'bets', 'plays'] as const;

/** How somebody has done. */
export interface Numbers extends Record<(typeof ANSWERS)[number], Answers> {
  /** Hands they've bet on. */
  hands: number;
  /** What they've won, with tips taken off. Below 0 when they've lost. */
  won: Cents;
}

/**
 * Everything about one player's Free Play. It's plain data, and only the functions in this file
 * change it. `Seat` is the table they sit at, as the table itself wants it saved.
 */
export interface FreePlay<Seat = unknown> {
  choice: TableChoice;
  /** What the player brings to this table, and what's known about them there. */
  cash: Cents;
  heat: Heat | null;
  /** Null before the first card of a table. */
  seat: Seat | null;
  /** What this table had come to when it was last written down. */
  wonHere: Cents;
  /** Settles everything that's left to chance, together with how many tables there have been. */
  seed: number;
  tables: number;
  /** Since the player picked this table, and ever since they last cleared it. */
  visit: Numbers;
  altogether: Numbers;
}

/** One for each version there has been, as for the Story in `save.ts`. This is the first. */
export const FREE_PLAY_UPGRADES: readonly Upgrade[] = [];

export function noNumbers(): Numbers {
  const none = (): Answers => ({ alone: { right: 0, asked: 0 }, helped: { right: 0, asked: 0 } });
  return { hands: 0, won: 0, counts: none(), bets: none(), plays: none() };
}

/** Sits down at a table of the player's choice, with new chips. `altogether` is from before. */
export function beginVisit<Seat>(
  choice: TableChoice,
  seed: number,
  altogether: Numbers = noNumbers(),
): FreePlay<Seat> {
  return {
    choice,
    cash: CHIPS_TO_BEGIN * choice.smallestBet,
    heat: null,
    seat: null,
    wonHere: 0,
    seed,
    tables: 0,
    visit: noNumbers(),
    altogether,
  };
}

/** What this table has come to so far, for the player. Only ever what they've already seen. */
export function writeWon(free: FreePlay, won: Cents): void {
  const change = won - free.wonHere;
  free.wonHere = won;
  free.visit.won += change;
  free.altogether.won += change;
}

/** On to the next table: the same again, with what the player has and what's known about them. */
export function nextTable(free: FreePlay, { cash, heat }: { cash: Cents; heat: Heat }): void {
  free.cash = cash;
  free.heat = heat;
  free.seat = null;
  free.wonHere = 0;
  free.tables += 1;
}

/** Back to nothing. A hand that's still going on is the first of the new numbers: its money is, too. */
export function clearNumbers(free: FreePlay, isInHand: boolean): void {
  const hands = isInHand ? 1 : 0;
  free.visit = { ...noNumbers(), hands };
  free.altogether = { ...noNumbers(), hands };
}

/**
 * Writes down one more answer. `seen` is every aid that has been on the table since the last hand
 * was over. It's judged exactly as in the Story.
 */
export function noteInFreePlay(free: FreePlay, note: Note, seen: readonly Aid[]): void {
  for (const numbers of [free.visit, free.altogether]) add(numbers, note, seen);
}

function add(numbers: Numbers, note: Note, seen: readonly Aid[]): void {
  switch (note.type) {
    case 'aid-asked-for':
    case 'bought-in':
      return;
    case 'bet':
      numbers.hands += 1;
      // With less than two smallest bets left there's nothing to choose.
      if (note.canRaise) count(numbers.bets, note, seen);
      return;
    case 'insurance':
    case 'play':
      count(numbers.plays, note, seen);
      return;
    case 'count-check':
      count(numbers.counts, note, seen);
  }
}

type Answer = Extract<Note, { grade: unknown }>;

function count(answers: Answers, note: Answer, seen: readonly Aid[]): void {
  const share = helpWith(note).some((aid) => seen.includes(aid)) ? answers.helped : answers.alone;
  share.asked += 1;
  if (note.grade.right) share.right += 1;
}

const COUNTS: readonly Aid[] = ['running count', 'true count'];

/** The aids that make this answer easier. */
function helpWith(note: Answer): readonly Aid[] {
  switch (note.type) {
    case 'count-check':
      // The decks left are what the running count was divided by, and nothing else says so.
      return note.question === 'decks left' ? ['true count'] : ['card values', ...COUNTS];
    case 'bet':
      return ['bet advice', ...COUNTS];
    case 'insurance':
      return ['play advice', ...COUNTS];
    case 'play':
      return note.grade.countPlay ? ['play advice', ...COUNTS] : ['play advice'];
  }
}
