import type { Money } from '../progress/levels.ts';

/** What kind of table it is. Everything on it has the same place, whichever it is. */
export type TableLook = 'casino' | 'kitchen';

/**
 * Matchsticks are only for the kitchen table, and money is for the others. But Earl can put chips on
 * his own table too.
 */
export function lookFor(money: Money | undefined, inKitchen = false): TableLook {
  return money === 'matchsticks' || inKitchen ? 'kitchen' : 'casino';
}
