import { dollars, type Cents } from '../engine/money.ts';
import { cardsLeft, trueCount } from './true-count.ts';
import type { Rules } from '../engine/rules.ts';
import type { Seat, Table } from '../engine/table.ts';

/** How much to bet at each count, in smallest bets. */
export interface BetTable {
  /** Which count it goes by. */
  readonly by: 'running' | 'true';
  /** Lowest count first. The first step starts below every count, so there's always one that fits. */
  readonly steps: readonly BetStep[];
}

export interface BetStep {
  /** This count or higher, up to the next step. */
  readonly from: number;
  readonly bets: number;
}

/** Level 5, at one deck. Decision 56. */
export const RUNNING_COUNT_BETS: BetTable = {
  by: 'running',
  steps: [
    { from: -Infinity, bets: 1 },
    { from: 1, bets: 2 },
    { from: 2, bets: 3 },
    { from: 3, bets: 4 },
  ],
};

/** From level 6. Decision 30. */
export const TRUE_COUNT_BETS: BetTable = {
  by: 'true',
  steps: [
    { from: -Infinity, bets: 1 },
    { from: 2, bets: 2 },
    { from: 3, bets: 4 },
    { from: 4, bets: 8 },
  ],
};

/** Where a blackjack only pays 6 to 5, the player is behind for longer. */
export const RUNNING_COUNT_BETS_AT_6_TO_5: BetTable = later(RUNNING_COUNT_BETS, 2);
export const TRUE_COUNT_BETS_AT_6_TO_5: BetTable = later(TRUE_COUNT_BETS, 3);

/** The same bets, each at a count that's this much higher. */
function later({ by, steps }: BetTable, more: number): BetTable {
  return { by, steps: steps.map(({ from, bets }) => ({ from: from + more, bets })) };
}

/**
 * The bet table for a set of rules: by the running count with one deck, as in Hot Springs, and by
 * the true count with more. Every set of rules was played out for this. What each count is worth
 * there is in docs/research/simulation-results.md, "What each count is worth at any table".
 */
export function betTableFor({ decks, blackjackPays }: Rules): BetTable {
  const early = blackjackPays === '3-to-2';
  if (decks === 1) return early ? RUNNING_COUNT_BETS : RUNNING_COUNT_BETS_AT_6_TO_5;
  return early ? TRUE_COUNT_BETS : TRUE_COUNT_BETS_AT_6_TO_5;
}

/** The step of the bet table that a count is on, from 0. Any step after that is for a good count. */
export function stepForCount(betTable: BetTable, count: number): number {
  return betTable.steps.findLastIndex(({ from }) => count >= from);
}

/** What the bet table says to bet at this count, or all the player can bet if that's less. */
export function betForCount(
  betTable: BetTable,
  count: number,
  smallestBet: Cents,
  most: Cents = Infinity,
): Cents {
  const { bets } = betTable.steps[stepForCount(betTable, count)]!;
  return asFarAs(most, bets * smallestBet, smallestBet);
}

/** What a seat should bet on the next round, going by the right running count. */
export function bestBet(table: Table, seat: number, running: number, betTable: BetTable): Cents {
  const count = countToBetBy(table, running);
  return betForCount(
    betTable,
    betTable.by === 'true' ? trueCount(count, cardsLeft(table).inShoe) : count,
    table.smallestBet,
    mostToBet(table.seats[seat]!),
  );
}

/**
 * The running count that the next round starts with. When a shuffle is due it's 0, whatever the old
 * shoe came to, because the next round is dealt from a new one.
 */
export function countToBetBy(table: Table, running: number): number {
  return table.shuffleDue ? 0 : running;
}

/** The least that counts as raising the bet: twice the smallest, or everything if that's less. */
export function leastRaise(smallestBet: Cents, most: Cents): Cents {
  return asFarAs(most, 2 * smallestBet, smallestBet);
}

function asFarAs(most: Cents, bet: Cents, smallestBet: Cents): Cents {
  return Math.max(smallestBet, Math.min(bet, most));
}

/** The biggest bet a seat can make: its cash and what it has already bet, in whole dollars. */
export function mostToBet(seat: Seat): Cents {
  const all = seat.cash + (seat.hands[0]?.bet ?? 0);
  return all - (all % dollars(1));
}

/**
 * The step of the bet table that a bet has reached, from 0. It's -1 for no bet at all, and there's
 * nothing above the last step, however big the bet is.
 */
export function stepForBet(betTable: BetTable, bet: Cents, smallestBet: Cents): number {
  return betTable.steps.findLastIndex(({ bets }) => bet >= bets * smallestBet);
}
