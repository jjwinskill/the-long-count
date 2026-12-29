import {
  betForCount,
  mostToBet,
  RUNNING_COUNT_BETS,
  TRUE_COUNT_BETS,
  type BetTable,
} from '../../src/counting/bets.ts';
import { exactChart, TAUGHT_CHART, type Chart } from '../../src/counting/chart.ts';
import { bestPlay, countPlayNow, shouldInsure } from '../../src/counting/strategy.ts';
import { decksLeft, trueCount } from '../../src/counting/true-count.ts';
import type { Play } from '../../src/engine/events.ts';
import type { Cents } from '../../src/engine/money.ts';
import type { Seat, Table } from '../../src/engine/table.ts';

/**
 * How good a simulated player is. Every skill is set on its own, so that a study can take one away
 * and see what that alone changes.
 */
export interface Skill {
  /**
   * The chart alone, or the five count-based plays as well. Insurance is one of those. The other two
   * are the chart, but for 16 against a 10: standing there whatever the count is, or as good as
   * tossing a coin.
   */
  plays: 'chart' | 'chart and count' | 'always stands on 16' | 'guesses on 16';
  /** The one chart the game teaches, or the published one for exactly the game being played. */
  chart: 'taught' | 'published';
  /** How it bets: any bet table, including the ones below that aren't in the game. */
  bets: BetTable;
  /** The chance of missing a card, for each card. 0 is a perfect count, and 0.01 is 1 in 100. */
  misses: number;
  /**
   * How it turns a running count into a true count. The game reads half decks. A player who never
   * divides uses the running count as if it were the true one. Whoever takes every shoe for one deck
   * does the same, and also says so when asked how many are left. `'by a guess'` divides by one and
   * a half, and says that or one deck, as good as tossing a coin.
   */
  divides:
    | 'by half decks'
    | 'by whole decks'
    | 'by one deck'
    | 'by one and a half'
    | 'by a guess'
    | 'never';
}

/** Everything the game teaches, without a single mistake. */
export const PERFECT: Skill = {
  plays: 'chart and count',
  chart: 'taught',
  bets: TRUE_COUNT_BETS,
  misses: 0,
  divides: 'by half decks',
};

/** The smallest bet at every count. */
export const FLAT = always(1);

/** Bets the same at every count: `always(8)` bets big and ignores the count. */
export function always(bets: number): BetTable {
  return { by: 'true', steps: [{ from: -Infinity, bets }] };
}

/** The smallest bet until the true count gets there, then one big bet. */
export function waitFor(from: number, bets: number): BetTable {
  return {
    by: 'true',
    steps: [
      { from: -Infinity, bets: 1 },
      { from, bets },
    ],
  };
}

/** What the game has taught by each level, played without mistakes. */
export function taughtBy(level: number): Skill {
  let bets = TRUE_COUNT_BETS;
  if (level < 5) bets = FLAT;
  else if (level === 5) bets = RUNNING_COUNT_BETS;
  return {
    plays: level < 8 ? 'chart' : 'chart and count',
    chart: 'taught',
    bets,
    misses: 0,
    divides: level < 8 ? 'by whole decks' : 'by half decks',
  };
}

const DECK = 52;

/** The true count this player works out from the running count it has. */
export function trueCountFor(
  { divides }: Pick<Skill, 'divides'>,
  running: number,
  inShoe: number,
): number {
  if (divides === 'by half decks') return trueCount(running, inShoe);
  if (divides === 'never' || divides === 'by one deck') return running;
  if (divides === 'by one and a half' || divides === 'by a guess') return Math.floor(running / 1.5);
  return Math.floor(running / wholeDecks(inShoe));
}

/** How many decks this player says are left. Someone who never divides can still judge them. */
export function decksLeftFor({ divides }: Pick<Skill, 'divides'>, inShoe: number): number {
  if (divides === 'by a guess') return heads(inShoe) ? 1 : 1.5;
  // Whoever never looks at the tray says what's right most of the time.
  if (divides === 'by one deck' || divides === 'by one and a half') return 1;
  return divides === 'by whole decks' ? wholeDecks(inShoe) : decksLeft(inShoe);
}

/** As good as a coin, without another source of chance: whether an even number of cards is left. */
function heads(inShoe: number): boolean {
  return inShoe % 2 === 0;
}

function wholeDecks(inShoe: number): number {
  return Math.max(1, Math.round(inShoe / DECK));
}

export function chartFor({ chart }: Skill, table: Table): Chart {
  return chart === 'taught' ? TAUGHT_CHART : exactChart(table.rules);
}

/** What this player bets when it thinks the running count is this. */
export function chooseBet(skill: Skill, table: Table, seat: Seat, running: number): Cents {
  const { bets } = skill;
  const inShoe = table.shoe.length - table.next;
  const count = bets.by === 'true' ? trueCountFor(skill, running, inShoe) : running;
  return betForCount(bets, count, table.smallestBet, mostToBet(seat));
}

export function chooseInsurance(skill: Skill, table: Table, running: number): boolean {
  return shouldInsure(table, countForPlays(skill, table, running));
}

export function choosePlay(skill: Skill, table: Table, chart: Chart, running: number): Play {
  if (countPlayNow(table)?.total === 16) {
    if (skill.plays === 'always stands on 16') return 'stand';
    if (skill.plays === 'guesses on 16') {
      return heads(table.shoe.length - table.next) ? 'stand' : 'hit';
    }
  }
  return bestPlay(table, countForPlays(skill, table, running), chart);
}

function countForPlays(skill: Skill, table: Table, running: number): number | null {
  if (skill.plays !== 'chart and count') return null;
  return trueCountFor(skill, running, table.shoe.length - table.next);
}
