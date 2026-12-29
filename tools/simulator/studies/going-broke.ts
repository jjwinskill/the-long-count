import { findLevel, MONEY_LEVELS, type Level } from '../../../src/progress/levels.ts';
import { isBroke } from '../game.ts';
import { always, taughtBy, waitFor, type Skill } from '../player.ts';
import { quantile, sum } from '../statistics.ts';
import { chance, number, table, type Study } from '../study.ts';
import { COUNTS, type Moves } from '../tasks.ts';
import type { BetTable } from '../../../src/counting/bets.ts';

/** One level in each town. The others there have a player more or less, which changes little. */
export const ONE_IN_EACH_TOWN: readonly [name: string, level: number][] = [
  ['Hot Springs', 5],
  ['Reno', 7],
  ['Las Vegas', 9],
];

/** What `src/progress/count-facts.ts` has, for the report card. */
export const countFacts: Study = {
  name: 'count-facts',
  seed: 18,
  run: async (bench) => {
    const sections = [];
    for (const [town, level] of ONE_IN_EACH_TOWN) {
      const pieces = await bench.moves({ level, rounds: bench.many(20e6, 40_000) });
      const { edges, next, share, ...facts } = factsFrom(pieces);
      // Four hands split and doubled come to more, but hardly ever.
      const results = facts.results.filter(([, often]) => often >= 0.00005);
      const percent = (one: number, digits = 1) => `${number(100 * one, digits)}%`;
      sections.push(
        `**${town}**`,
        table(
          ['What one bet comes to', 'Share of hands'],
          results.map(([halves, often]) => [number(halves / 2, 1), percent(often, 2)]),
        ),
        table(
          ['Count', 'Share of hands', 'Player’s edge', ...COUNTS.map((to) => `Next is ${to}`)],
          COUNTS.map((count, at) => [
            count,
            percent(share[at]!),
            percent(edges[at]!, 2),
            ...next[at]!.map((one) => percent(one)),
          ]),
        ),
      );
    }
    return sections.join('\n\n');
  },
};

/** Everything added up and turned into shares. */
export function factsFrom(pieces: readonly Moves[]) {
  const add = (of: (piece: Moves) => number) => sum(pieces.map(of));
  const hands = COUNTS.map((_, at) => add((piece) => piece.hands[at]!));
  const all = sum(hands);
  const halves = [...new Set(pieces.flatMap(({ results }) => Object.keys(results).map(Number)))];
  return {
    results: halves
      .toSorted((one, other) => one - other)
      .map((half): [number, number] => [half, add(({ results }) => results[half] ?? 0) / all]),
    share: hands.map((some) => some / all),
    edges: COUNTS.map((_, at) => add(({ won }) => won[at]!) / hands[at]!),
    next: COUNTS.map((_, from) => {
      const goes = COUNTS.map((_, to) => add(({ next }) => next[from]![to]!));
      return goes.map((some) => some / sum(goes));
    }),
  };
}

/** Ways of betting, from what's taught to throwing it all in. */
const PLAYERS: readonly [string, (level: Level) => BetTable | null][] = [
  ['As taught', ({ level }) => taughtBy(level).bets],
  ['4 at every count', () => always(4)],
  ['8 at every count', () => always(8)],
  ['16 at every count', () => always(16)],
  ['8 at a good count', (level) => atGoodCounts(level, 8)],
  ['20 at a good count', (level) => atGoodCounts(level, 20)],
  ['60 at a good count', (level) => atGoodCounts(level, 60)],
];

/** Before level 5 nobody knows what a good count is. */
function atGoodCounts({ level, betTable }: Level, bets: number): BetTable | null {
  if (level < 5) return null;
  return { ...waitFor(betTable.steps[1]!.from, bets), by: betTable.by };
}

/** The chance of going broke that's on the report card, against going broke. */
export const goingBroke: Study = {
  name: 'going-broke',
  seed: 19,
  run: async (bench) => {
    const rows = [];
    for (const level of MONEY_LEVELS) {
      for (const [name, betsAt] of PLAYERS) {
        const bets = betsAt(level);
        if (!bets) continue;
        const skill: Skill = { ...taughtBy(level.level), bets };
        const { cash } = await bench.tries({
          setting: level,
          skill,
          cash: level.minimumCash,
          mostRounds: level.length.hands,
          tries: bench.many(40_000, 100),
        });
        const broke = cash.filter((end) => isBroke(end, level)).length;
        // One evening's bets are all that a report card has to go by, and evenings differ.
        const said = await bench.chances({
          level: level.level,
          skill,
          tries: bench.many(100, 2),
        });
        const percent = (one: number) => `${number(100 * one, 1)}%`;
        rows.push([
          number(level.level),
          name,
          chance(broke, cash.length),
          percent(sum(said) / said.length),
          `${percent(quantile(said, 0.05))} to ${percent(quantile(said, 0.95))}`,
          number(100 * (sum(said) / said.length - broke / cash.length), 1),
        ]);
      }
    }
    return table(
      [
        'Level',
        'Bets',
        'Goes broke',
        'The report card says, on average',
        'And on 9 evenings of 10',
        'Off by, in points',
      ],
      rows,
    );
  },
};

/** For the test that the numbers in the game are the ones on the page. */
export const TOWN_LEVELS = ONE_IN_EACH_TOWN.map(([, level]) => findLevel(level));
