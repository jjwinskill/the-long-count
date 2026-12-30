import { COUNT_PLAYS } from '../../../src/counting/count-plays.ts';
import { dollars } from '../../../src/engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, LAS_VEGAS } from '../../../src/engine/rules.ts';
import { sum, type Measured } from '../statistics.ts';
import { showGain, table, type Study } from '../study.ts';
import { INSURANCE, type Weighed, type WeighedPlays } from '../weigh.ts';

const COUNTS = [-2, -1, 0, 1, 2, 3, 4, 5, 6];

/** What standing, or insurance, is worth at each true count, with each number of decks. */
export const countPlays: Study = {
  name: 'count-plays',
  seed: 22,
  run: async (bench) => {
    const rows: string[][] = [];
    for (const decks of [1, 2, 4, 6] as const) {
      for (const dealerHitsSoft17 of [true, false]) {
        const dealtBeforeShuffle = DEALT_BEFORE_SHUFFLE[decks];
        const rules = { ...LAS_VEGAS, decks, dealtBeforeShuffle, dealerHitsSoft17 };
        const pieces = await bench.weigh({
          setting: { rules, smallestBet: dollars(5), others: 1 },
          rounds: bench.many(60e6, 20_000),
          orders: 64,
        });
        const plays = COUNT_PLAYS.map(({ total, against }) => `${total} against ${against}`);
        for (const play of [INSURANCE, ...plays]) {
          rows.push([
            `${decks}, ${dealerHitsSoft17 ? 'H17' : 'S17'}`,
            play === INSURANCE ? 'Taking insurance' : `Standing on ${play}`,
            ...COUNTS.map((count) => gain(pieces, play, count)),
          ]);
        }
      }
    }
    const counts = COUNTS.map((count) =>
      count > 0 ? `+${count}` : String(count).replace('-', '−'),
    );
    return table(['Decks', 'Play', ...counts], rows);
  },
};

function gain(pieces: readonly WeighedPlays[], play: string, count: number): string {
  const each = pieces.map((piece) => piece[play]?.[count] ?? { hands: 0, gained: 0 });
  if (sum(each.map(({ hands }) => hands)) === 0) return '';
  return `${showGain(average(each), 1, 100)}%`;
}

/** The average, with a margin from how much the pieces differ, as in `measure`. */
function average(each: readonly Weighed[]): Measured {
  const value = sum(each.map(({ gained }) => gained)) / sum(each.map(({ hands }) => hands));
  const usual = sum(each.map(({ hands }) => hands)) / each.length;
  const squares = sum(each.map(({ gained, hands }) => ((gained - value * hands) / usual) ** 2));
  return { value, margin: 2 * Math.sqrt(squares / (each.length - 1) / each.length) };
}
