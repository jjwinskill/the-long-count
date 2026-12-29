import type { Money } from '../progress/levels.ts';

/** What kind of table it is. Everything on it has the same place, whichever it is. */
export type TableLook = 'casino' | 'kitchen';

/** Matchsticks are for the kitchen table, and money is for the others. */
export function lookFor(money: Money | undefined): TableLook {
  return money === 'matchsticks' ? 'kitchen' : 'casino';
}
