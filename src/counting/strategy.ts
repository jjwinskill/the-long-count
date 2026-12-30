import { points } from '../engine/card.ts';
import { isSoft, total } from '../engine/hand.ts';
import { whoseTurn, whyNot, type Refusal } from '../engine/why-not.ts';
import { TAUGHT_CHART, type Chart, type PairCell } from './chart.ts';
import {
  countPlayFor,
  TAUGHT_NUMBERS,
  type CountNumbers,
  type CountPlay,
} from './count-plays.ts';
import type { Play } from '../engine/events.ts';
import type { Table } from '../engine/table.ts';

/** Says whether the player may double or split right now. */
type Allowed = (table: Table, play: 'double' | 'split') => boolean;

/**
 * The best play for whoever's turn it is, and always one the rules allow. Only for when
 * `table.waitingFor` is `'play'`.
 *
 * With a true count, the count-based plays come before the chart. Without one (null), it's the chart
 * alone.
 */
export function bestPlay(
  table: Table,
  trueCount: number | null,
  chart: Chart = TAUGHT_CHART,
  allowed: Allowed = byTheRules,
  numbers: CountNumbers = TAUGHT_NUMBERS,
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
    const play = countPlayFor(sum, dealer, numbers);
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

/**
 * The count-based play for the hand that's being played, whether or not the count is high enough
 * for it now. Null for every other hand, and for a pair that's split at any count.
 */
export function countPlayNow(table: Table): CountPlay | null {
  if (bestPlay(table, Infinity) === bestPlay(table, null)) return null;
  const { hand } = whoseTurn(table);
  return countPlayFor(total(hand.cards), points(table.dealer.cards[0]!)) ?? null;
}

/**
 * Whether the player who's being asked should take insurance. Without a true count (null), or
 * without the cash for it, the answer is always no. Only for when `table.waitingFor` is
 * `'insurance'`.
 */
export function shouldInsure(
  table: Table,
  trueCount: number | null,
  { insureFrom }: CountNumbers = TAUGHT_NUMBERS,
): boolean {
  return trueCount !== null && trueCount >= insureFrom && whyNotInsure(table) === null;
}

/** Why the player who's being asked can't take insurance, or null if they can. */
export function whyNotInsure(table: Table): Refusal | null {
  return whyNot(table, { type: 'insure', seat: table.turn!.seat, take: true });
}
