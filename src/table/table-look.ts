import type { Money } from '../progress/levels.ts';

/** What kind of table it is. Everything on it has the same place, whichever it is. */
export type TableLook = 'casino' | 'kitchen' | 'motel';

/** A table that isn't in a casino, though there may be real chips on it. */
export type Home = Exclude<TableLook, 'casino'>;

/**
 * Matchsticks are only for the kitchen table, and money is for the others. But Earl can put chips on
 * his own table too, and so can Lorraine in her motel room.
 */
export function lookFor(money: Money | undefined, home: Home | null = null): TableLook {
  return money === 'matchsticks' ? 'kitchen' : (home ?? 'casino');
}
