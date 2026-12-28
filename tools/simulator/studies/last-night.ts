import { dollars, type Cents } from '../../../src/engine/money.ts';
import { isBroke } from '../game.ts';
import { LAST_NIGHT } from '../levels.ts';
import { always, FLAT, PERFECT, waitFor, type Skill } from '../player.ts';
import { mean, quantile } from '../statistics.ts';
import { chance, money, number, table, type Bench, type Study } from '../study.ts';
import { CANDIDATES } from './bet-tables.ts';

/** Long enough that every try ends one way or the other, however small its bets. */
const NO_END = 100_000;

const HEADINGS = [
  'Player',
  'Reaches the money',
  'And passes the grades',
  'Hands, the middle try',
  'Hands, half of all tries',
  'Hands, average',
  'Under 30 hands',
  'Over 200 hands',
];

async function play(
  bench: Bench,
  skill: Skill,
  others: number = LAST_NIGHT.others,
): Promise<string[]> {
  const { rules, smallestBet, startsWith, goal } = LAST_NIGHT;
  const { cash, rounds, passed } = await bench.tries({
    setting: { rules, smallestBet, others },
    skill,
    cash: startsWith,
    goal,
    mostRounds: NO_END,
    // The Finale has the same pass marks as level 9.
    gradedAs: 9,
    tries: bench.many(40_000, 100),
  });
  allEnded(cash, smallestBet, goal);
  const part = (is: (rounds: number) => boolean) => chance(rounds.filter(is).length, rounds.length);
  return [
    chance(cash.filter((end) => end >= goal).length, cash.length),
    chance(cash.filter((end, one) => end >= goal && passed[one]).length, cash.length),
    number(quantile(rounds, 0.5)),
    `${number(quantile(rounds, 0.25))} to ${number(quantile(rounds, 0.75))}`,
    number(mean(rounds)),
    part((hands) => hands < 30),
    part((hands) => hands > 200),
  ];
}

/** A try that was cut short would count as a failure, and nobody would notice. */
export function allEnded(cash: readonly Cents[], smallestBet: Cents, goal: Cents): void {
  const unfinished = cash.filter((end) => end < goal && !isBroke(end, { smallestBet })).length;
  if (unfinished > 0) throw new Error(`${unfinished} tries stopped before they were decided`);
}

/** $750,000, playing for the final $250,000. */
export const lastNight: Study = {
  name: 'last-night',
  seed: 8,
  run: async (bench) => {
    const players: [string, Skill][] = [
      ...CANDIDATES.map(({ name, bets }): [string, Skill] => [name, { ...PERFECT, bets }]),
      ['Only ever 2 at a good count', { ...PERFECT, bets: waitFor(2, 2) }],
      ['Waits for +3, then bets 8', { ...PERFECT, bets: waitFor(3, 8) }],
      ['Waits for +3, then bets 20', { ...PERFECT, bets: waitFor(3, 20) }],
      ['Everything at a good count', { ...PERFECT, bets: waitFor(2, 1_000) }],
      ['The smallest bet always', { ...PERFECT, bets: FLAT }],
      ['8 at every count', { ...PERFECT, bets: always(8) }],
      ['Four steps, but the chart alone', { ...PERFECT, plays: 'chart' }],
      ['Four steps, but misses 1 card in 100', { ...PERFECT, misses: 0.01 }],
      ['Four steps, but never divides', { ...PERFECT, divides: 'never' }],
    ];
    const rows = [];
    for (const [name, skill] of players) rows.push([name, ...(await play(bench, skill))]);
    const company = [];
    for (const others of [0, 1, 2, 3, 4]) {
      company.push([number(others), ...(await play(bench, PERFECT, others))]);
    }
    return [
      table(HEADINGS, rows),
      '**Four steps, with other numbers of players at the table**',
      table(['Other players', ...HEADINGS.slice(1)], company),
    ].join('\n\n');
  },
};

/** The montage that opens the Finale, played out in full: how long $200,000 takes to grow. */
export const openingMontage: Study = {
  name: 'opening-montage',
  seed: 9,
  run: async (bench) => {
    const rows = [];
    for (const smallestBet of [500, 1_000, 2_000, 5_000, 10_000].map(dollars)) {
      const { cash, rounds } = await bench.tries({
        setting: { rules: LAST_NIGHT.rules, smallestBet, others: 0 },
        skill: PERFECT,
        cash: LAST_NIGHT.minimumCash,
        goal: LAST_NIGHT.startsWith,
        mostRounds: bench.many(1e7, 1_000),
        tries: bench.many(4_000, 20),
      });
      if (bench.size === 'full') allEnded(cash, smallestBet, LAST_NIGHT.startsWith);
      const made = rounds.filter((_, one) => cash[one]! >= LAST_NIGHT.startsWith);
      rows.push([
        money(smallestBet),
        chance(made.length, cash.length),
        made.length > 0 ? number(quantile(made, 0.5)) : 'None got there',
      ]);
    }
    return table(
      ['Smallest bet', 'Gets from $200,000 to $750,000', 'Hands it takes, the middle one'],
      rows,
    );
  },
};
