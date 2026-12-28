import { act } from '../act.ts';
import { dollars } from '../money.ts';
import { seededRandom, shuffle } from '../shuffle.ts';
import { cardsToShuffle, openTable, SEATS, type Table } from '../table.ts';
import { whyNot, type Action } from '../why-not.ts';
import type { Play, TableEvent } from '../events.ts';
import type { Rules } from '../rules.ts';

export interface Step {
  table: Table;
  action: Action;
  /** What that action made happen. */
  events: TableEvent[];
}

export interface Length {
  rules: Rules;
  seed: number;
  /** Counted in actions tried, not rounds, because a broken engine might never finish a round. */
  actions: number;
}

const PLAYS: Play[] = ['hit', 'stand', 'double', 'split'];

/**
 * A long game where players come, go, tip, bet and play with no sense at all. One seed always gives
 * the same game. `check` sees the table after every action that the rules allowed. If it returns a
 * problem, the game stops there and says what it was.
 */
export function playAtRandom(
  { rules, seed, actions }: Length,
  check: (step: Step) => string | null | void,
): { rounds: number; problem: string | null } {
  const table = openTable(rules, dollars(5));
  const random = seededRandom(seed);
  let rounds = 0;
  let midRoundShuffles = 0;
  for (let tried = 0; tried < actions; tried++) {
    const action = somethingToDo(table, (limit) => Math.floor(random() * limit), random);
    const events: TableEvent[] = [];
    if (act(table, action, events)) continue;
    if (events.at(-1)?.type === 'round-over') {
      rounds += 1;
      midRoundShuffles = 0;
    }
    if (action.type === 'shuffle' && table.step !== 'bets') midRoundShuffles += 1;
    // A dealer who never stops drawing would otherwise fill the table with cards until time runs out.
    const stuck = midRoundShuffles > 3 ? 'the round never ends' : null;
    const problem = check({ table, action, events }) ?? stuck;
    if (problem) return { rounds, problem: `${problem}, after "${action.type}"` };
  }
  return { rounds, problem: null };
}

function somethingToDo(
  table: Table,
  below: (limit: number) => number,
  random: () => number,
): Action {
  if (table.waitingFor === 'shuffle') {
    return { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) };
  }
  if (below(50) === 0) return { type: 'call-shuffle' };
  const seat = table.turn?.seat ?? below(SEATS);
  if (below(50) === 0) return { type: 'change-cash', seat, change: 25 * (below(100) - 50) };
  if (table.waitingFor === 'insurance') return { type: 'insure', seat, take: below(2) === 0 };
  if (table.waitingFor === 'play') {
    // Splitting whenever it's allowed fills the table with cards, which ordinary play rarely does.
    const split = { type: 'split', seat } as const;
    return whyNot(table, split) ? { type: PLAYS[below(3)]!, seat } : split;
  }
  if (!table.seats[seat]) return { type: 'sit', seat, cash: dollars(below(500)) };
  if (below(20) === 0) return { type: 'leave', seat };
  if (below(3) === 0) return { type: 'deal' };
  return { type: 'bet', seat, bet: dollars(below(60)) };
}
