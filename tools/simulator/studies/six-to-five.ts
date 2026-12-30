import { dollars } from '../../../src/engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, LAS_VEGAS } from '../../../src/engine/rules.ts';
import { FLAT, PERFECT } from '../player.ts';
import { difference, WON_PER_ROUND } from '../statistics.ts';
import { show, table, type Study } from '../study.ts';

/** From the table on page 47 of Modern Blackjack, dealt to a cut card. In section 1 of counting-math.md. */
export const PUBLISHED = { 1: 1.37, 2: 1.367, 4: 1.36, 6: 1.358 } as const;

/**
 * What it costs when a blackjack pays 6 to 5: both tables were dealt the same cards, so all that's
 * left between them is what the blackjacks pay.
 */
export const sixToFive: Study = {
  name: 'six-to-five',
  seed: 23,
  run: async (bench) => {
    const rows: string[][] = [];
    for (const decks of [1, 2, 4, 6] as const) {
      const play = (blackjackPays: '3-to-2' | '6-to-5') =>
        bench.rounds({
          setting: {
            rules: {
              ...LAS_VEGAS,
              decks,
              dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[decks],
              blackjackPays,
            },
            smallestBet: dollars(5),
            others: 0,
          },
          skill: { ...PERFECT, plays: 'chart', bets: FLAT },
          rounds: bench.many(100e6, 20_000),
        });
      const cost = difference(await play('3-to-2'), await play('6-to-5'), WON_PER_ROUND);
      const inDollars = [5, 25, 100].map((bet) => `$${(100 * cost.value * bet).toFixed(2)}`);
      rows.push([String(decks), String(PUBLISHED[decks]), show(cost, 3, 100), ...inDollars]);
    }
    return table(
      [
        'Decks',
        'Published, in bets for 100 hands',
        'Measured',
        'Always betting $5',
        'Always $25',
        'Always $100',
      ],
      rows,
    );
  },
};
