import { dollars } from '../../../src/engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, type Rules } from '../../../src/engine/rules.ts';
import { FLAT, PERFECT } from '../player.ts';
import { measure, WON_PER_BET } from '../statistics.ts';
import { percent, table, type Bench, type Study } from '../study.ts';
import { FURTHEST_COUNT } from '../tasks.ts';
import { describe } from './house-edge.ts';

/** Every set of rules that can be picked in Free Play, with this many decks. */
export function everyRules(decks: Rules['decks']): Rules[] {
  const both = [true, false];
  return both.flatMap((dealerHitsSoft17) =>
    (['any-two-cards', '10-or-11'] as const).flatMap((doubleOn) =>
      both.flatMap((doubleAfterSplit) =>
        (['3-to-2', '6-to-5'] as const).map((blackjackPays) => ({
          decks,
          dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[decks],
          dealerHitsSoft17,
          doubleOn,
          doubleAfterSplit,
          blackjackPays,
        })),
      ),
    ),
  );
}

/** The counts that matter for raising a bet. The last one is that or higher. */
const FROM = 0;

/**
 * What each count is worth to somebody who plays by the chart and the count, at every table there
 * can be in Free Play. That's what its bet tables go by.
 */
export const everyTable: Study = {
  name: 'every-table',
  seed: 21,
  run: async (bench) => {
    const oneDeck = await rowsFor(bench, everyRules(1), 'running');
    const more = await rowsFor(
      bench,
      ([2, 4, 6] as const).flatMap((decks) => everyRules(decks)),
      'true',
    );
    const counts = Array.from({ length: FURTHEST_COUNT - FROM + 1 }, (_, at) => {
      const count = FROM + at;
      const name = count > 0 ? `+${count}` : String(count);
      return count === FURTHEST_COUNT ? `${name} or higher` : name;
    });
    return [
      `**By the running count**\n\n${table(['Game', 'Blackjack pays', ...counts], oneDeck)}`,
      `**By the true count**\n\n${table(['Game', 'Blackjack pays', ...counts], more)}`,
    ].join('\n\n');
  },
};

async function rowsFor(
  bench: Bench,
  games: readonly Rules[],
  byCount: 'running' | 'true',
): Promise<string[][]> {
  const rows: string[][] = [];
  for (const rules of games) {
    const chunks = await bench.rounds({
      setting: { rules, smallestBet: dollars(5), others: 0 },
      skill: { ...PERFECT, bets: FLAT },
      rounds: bench.many(100e6, 4_000),
      byCount,
    });
    const cells: string[] = [];
    for (let count = FROM; count <= FURTHEST_COUNT; count++) {
      const none = { rounds: 0, bet: 0, won: 0, squared: 0 };
      const here = chunks.map((chunk) => chunk.byCount[count] ?? none);
      const played = here.some(({ rounds }) => rounds > 0);
      cells.push(played ? percent(measure(here, WON_PER_BET), 2) : '');
    }
    rows.push([describe(rules), rules.blackjackPays.replaceAll('-', ' '), ...cells]);
  }
  return rows;
}
