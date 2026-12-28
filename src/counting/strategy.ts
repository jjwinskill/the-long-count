import { points } from '../engine/card.ts';
import { isSoft, total } from '../engine/hand.ts';
import { whoseTurn, whyNot } from '../engine/why-not.ts';
import { TAUGHT_CHART, type Chart, type PairCell } from './chart.ts';
import { countPlayFor, INSURE_FROM } from './count-plays.ts';
import type { Play } from '../engine/events.ts';
import type { Table } from '../engine/table.ts';

/** Says whether the player may double or split right now. */
type Allowed = (table: Table, play: 'double' | 'split') => boolean;

/**
 * The best play for whoever's turn it is. Only for when the table is waiting for a play, and it's
 * always one the rules allow.
 *
 * With a true count, the count-based plays come before the chart. Without one (null), it's the chart
 * alone.
 */
export function bestPlay(
  table: Table,
  trueCount: number | null,
  chart: Chart = TAUGHT_CHART,
  allowed: Allowed = byTheRules,
): Play {
  const { hand } = whoseTurn(table);
  const { cards } = hand;
  const dealer = points(table.dealer.cards[0]!);
  const column = dealer - 2;

  // First, whether to split. If the chart would but the rules won't let it, the pair is played as
  // its total, like any other hand.
  let pair: PairCell | undefined;
  if (cards.length === 2 && points(cards[0]!) === points(cards[1]!)) {
    pair = chart.pair[points(cards[0]!)]?.[column];
    const split = pair === 'P' || (pair === 'Ph' && table.rules.doubleAfterSplit);
    if (split && allowed(table, 'split')) return 'split';
  }

  const sum = total(cards);
  const soft = isSoft(cards);
  if (trueCount !== null && !soft) {
    const play = countPlayFor(sum, dealer);
    if (play && trueCount >= play.from) return 'stand';
  }

  // One deck has a pair that isn't split and isn't played as its total either: 7-7 against a 10.
  if (pair === 'S') return 'stand';
  switch ((soft ? chart.soft : chart.hard)[sum]![column]!) {
    case 'Dh':
      return allowed(table, 'double') ? 'double' : 'hit';
    case 'Ds':
      return allowed(table, 'double') ? 'double' : 'stand';
    case 'S':
      return 'stand';
    case 'H':
      return 'hit';
  }
}

function byTheRules(table: Table, type: 'double' | 'split'): boolean {
  return whyNot(table, { type, seat: table.turn!.seat }) === null;
}

/** Whether to take insurance. Without a true count (null) the answer is always no. */
export function shouldInsure(trueCount: number | null): boolean {
  return trueCount !== null && trueCount >= INSURE_FROM;
}
