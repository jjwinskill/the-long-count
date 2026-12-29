import { TRUE_COUNT_BETS, type BetTable } from '../../../src/counting/bets.ts';
import { isBroke } from '../game.ts';
import { findLevel } from '../../../src/progress/levels.ts';
import { FLAT, PERFECT, taughtBy, waitFor } from '../player.ts';
import {
  BET_PER_ROUND,
  difference,
  measure,
  ratio,
  shareDifference,
  swing,
  WON_PER_ROUND,
} from '../statistics.ts';
import { chance, money, number, show, showGain, table, type Study } from '../study.ts';
import type { Rounds } from '../tasks.ts';

/** Levels 5 and 6 as they're played, each with its bet table and without. */
export const againstFlat: Study = {
  name: 'against-flat',
  seed: 6,
  run: async (bench) => {
    const rows = [];
    for (const number of [5, 6]) {
      const level = findLevel(number);
      const play = (bets: BetTable) =>
        bench.rounds({
          setting: level,
          skill: { ...taughtBy(number), bets },
          rounds: bench.many(100e6, 20_000),
        });
      const flat = await play(FLAT);
      const raised = await play(taughtBy(number).bets);
      const gain = difference(raised, flat, WON_PER_ROUND);
      rows.push([
        `Level ${number}`,
        show(measure(flat, WON_PER_ROUND), 2, 100),
        show(measure(raised, WON_PER_ROUND), 2, 100),
        showGain(gain, 2, 100),
        `${showGain(gain, 2, level.smallestBet)}`.replace(/^([+-])/, '$1$'),
      ]);
    }
    return table(
      ['Level', 'Flat bets', 'With the bet table', 'Difference', 'Difference in dollars'],
      rows,
    );
  },
};

function byTrueCount(...steps: [from: number, bets: number][]): BetTable {
  return {
    by: 'true',
    steps: [{ from: -Infinity, bets: 1 }, ...steps.map(([from, bets]) => ({ from, bets }))],
  };
}

/** What could replace the four steps. `toLearn` is how many separate facts there are to remember. */
export const CANDIDATES: { name: string; bets: BetTable; toLearn: string }[] = [
  {
    name: 'Four steps: 1, then 2, 4, 8 from +2',
    bets: TRUE_COUNT_BETS,
    toLearn: '3: start at +2, double each time, stop at 8',
  },
  {
    name: 'Bet the count: 2 at +2, 3 at +3, up to 8',
    bets: byTrueCount([2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [7, 7], [8, 8]),
    toLearn: '2: bet the count, stop at 8',
  },
  {
    name: 'Slow climb: 2, 4, 6, 8, 10, 12 from +2',
    bets: byTrueCount([2, 2], [3, 4], [4, 6], [5, 8], [6, 10], [7, 12]),
    toLearn: '3: start at +2, add 2 each time, stop at 12',
  },
  {
    name: 'One jump: 8 from +2',
    bets: waitFor(2, 8),
    toLearn: '2: from +2, bet 8',
  },
  {
    name: 'A step sooner: 2, 4, 8 from +1',
    bets: byTrueCount([1, 2], [2, 4], [3, 8]),
    toLearn: '3: start at +1, double each time, stop at 8',
  },
  {
    name: 'A step further: 2, 4, 8, 16 from +2',
    bets: byTrueCount([2, 2], [3, 4], [4, 8], [5, 16]),
    toLearn: '3: start at +2, double each time, stop at 16',
  },
  {
    // Added after the first run, because a reviewer asked for it.
    name: 'Gentler climb: 2, 4, 6, 8, 10 from +2',
    bets: byTrueCount([2, 2], [3, 4], [4, 6], [5, 8], [6, 10]),
    toLearn: '3: start at +2, add 2 each time, stop at 10',
  },
];

/**
 * The four steps against six others, at four decks and a full table, as in levels 9 and 10.
 *
 * How the winner is picked was settled before the first run. The owner's four steps stay, unless
 * another table does all three of these: it needs at least 10% fewer hands until skill beats luck,
 * it goes broke no more often, and there's no more to remember.
 */
export const betTables: Study = {
  name: 'bet-tables',
  seed: 7,
  run: async (bench) => {
    const level = findLevel(9);
    // A small run starts with less, so that somebody goes broke in it.
    const longRun = {
      cash: bench.many(level.minimumCash, level.minimumCash / 10),
      mostRounds: bench.many(10_000, 200),
      tries: bench.many(4_000, 50),
    };
    const rows = [];
    let ours;
    let oursBroke;
    for (const { name, bets, toLearn } of CANDIDATES) {
      const skill = { ...PERFECT, bets };
      const chunks = await bench.rounds({
        setting: level,
        skill,
        rounds: bench.many(40e6, 10_000),
      });
      ours ??= chunks;
      const won = measure(chunks, WON_PER_ROUND);
      const weeks = await bench.tries({ setting: level, skill, ...longRun });
      const broke = weeks.cash.map((cash) => isBroke(cash, level));
      oursBroke ??= broke;
      const isOurs = chunks === ours;
      rows.push([
        name,
        toLearn,
        number(measure(chunks, BET_PER_ROUND).value, 2),
        show(won, 2, 100),
        isOurs ? '' : showGain(difference(chunks, ours, WON_PER_ROUND), 2, 100),
        number(swing(chunks) * 10, 0),
        untilAhead(chunks),
        untilAheadAgainst(chunks, ours),
        chance(broke.filter(Boolean).length, broke.length),
        isOurs ? '' : showGain(shareDifference(broke, oursBroke), 1, 100),
      ]);
    }
    return table(
      [
        'Bet table, in smallest bets',
        'Facts to remember',
        'Average bet',
        'Wins per 100 hands',
        'Against four steps',
        'Usual swing over 100 hands',
        'Thousand hands until skill beats luck',
        'Against four steps',
        `Goes broke in ${number(longRun.mostRounds)} hands, starting with ${money(longRun.cash)}`,
        'Against four steps',
      ],
      rows,
    );
  },
};

/** Whether the order changes where there's nobody else, and in Reno, where the table is taught. */
export const betTablesElsewhere: Study = {
  name: 'bet-tables-elsewhere',
  seed: 14,
  run: async (bench) => {
    const places = [
      { name: 'Four decks, alone at the table', setting: { ...findLevel(9), others: 0 }, level: 9 },
      { name: 'Two decks, as in level 6', setting: findLevel(6), level: 6 },
    ];
    const sections = [];
    const mostRounds = bench.many(10_000, 200);
    for (const { name, setting, level } of places) {
      const rows = [];
      let ours;
      let oursBroke;
      const cash = bench.many(setting.minimumCash, setting.minimumCash / 4);
      for (const { name, bets } of CANDIDATES) {
        const skill = { ...taughtBy(level), bets };
        const chunks = await bench.rounds({ setting, skill, rounds: bench.many(40e6, 10_000) });
        ours ??= chunks;
        const weeks = { setting, skill, cash, mostRounds, tries: bench.many(4_000, 50) };
        const broke = (await bench.tries(weeks)).cash.map((end) => isBroke(end, setting));
        oursBroke ??= broke;
        rows.push([
          name,
          show(measure(chunks, WON_PER_ROUND), 2, 100),
          chunks === ours ? '' : showGain(difference(chunks, ours, WON_PER_ROUND), 2, 100),
          untilAhead(chunks),
          untilAheadAgainst(chunks, ours),
          chance(broke.filter(Boolean).length, broke.length),
          chunks === ours ? '' : showGain(shareDifference(broke, oursBroke), 1, 100),
        ]);
      }
      const headings = [
        'Bet table, in smallest bets',
        'Wins per 100 hands',
        'Against four steps',
        'Thousand hands until skill beats luck',
        'Against four steps',
        `Goes broke in ${number(mostRounds)} hands, starting with ${money(cash)}`,
        'Against four steps',
      ];
      sections.push(`**${name}**\n\n${table(headings, rows)}`);
    }
    return sections.join('\n\n');
  },
};

/**
 * In thousands, how many hands it takes until the average win is as big as the usual swing. By then
 * a player is ahead about five times in six. The fewer, the more is won for the same risk.
 */
export function untilAhead(chunks: Rounds[]): string {
  const { value, margin } = measure(chunks, WON_PER_ROUND);
  // Nobody who loses on average gets there.
  if (value <= 0) return 'Never';
  const thousands = (swing(chunks) / value) ** 2 / 1000;
  return `${number(thousands, 1)} ± ${number((2 * thousands * margin) / value, 1)}`;
}

/** How many more hands that is than with the four steps, in percent. Dealt the same shoes. */
export function untilAheadAgainst(chunks: Rounds[], ours: Rounds[]): string {
  if (chunks === ours) return '';
  const won = ratio(chunks, ours, WON_PER_ROUND);
  if (measure(chunks, WON_PER_ROUND).value <= 0 || won.value <= 0) return 'Never';
  const hands = (swing(chunks) / swing(ours) / won.value) ** 2;
  const more = { value: hands - 1, margin: (2 * hands * won.margin) / won.value };
  return `${showGain(more, 0, 100)}%`;
}
