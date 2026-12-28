import { TRUE_COUNT_BETS } from '../../counting/bets.ts';
import { act } from '../../engine/act.ts';
import { dollars } from '../../engine/money.ts';
import { LAS_VEGAS, RENO, type Rules } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';

/** What a pit boss sees in these tests. The table and its rules are the game's own. */
export const SMALLEST = dollars(25);
/** What the bet table goes through, in smallest bets: 1, 2, 4 and 8. */
export const BET_TABLE = TRUE_COUNT_BETS.steps.map(({ bets }) => bets);
export const TOWNS = { reno: RENO, vegas: LAS_VEGAS };

/** Numbers by chance, the same every time. */
export const chance = seededRandom;

/** A table where this share of the cards that come before the cut card has been dealt. */
export function dealt(rules: Rules, share: number): Table {
  const table = openTable(rules, SMALLEST);
  act(table, { type: 'shuffle', shoe: cardsToShuffle(table) });
  table.next = Math.ceil(table.shoe.length * rules.dealtBeforeShuffle * share);
  return table;
}
