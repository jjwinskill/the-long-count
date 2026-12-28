import { RUNNING_COUNT_BETS, TRUE_COUNT_BETS } from '../../../src/counting/bets.ts';
import { dollars } from '../../../src/engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../../src/engine/rules.ts';
import { FLAT, PERFECT, type Skill } from '../player.ts';
import { difference, measure, sum, WON_PER_BET, WON_PER_ROUND } from '../statistics.ts';
import { number, percent, show, table, type Study } from '../study.ts';

export const TOWNS = [
  { town: 'Hot Springs', rules: HOT_SPRINGS, bets: RUNNING_COUNT_BETS, decks: 'the running count' },
  { town: 'Reno', rules: RENO, bets: TRUE_COUNT_BETS, decks: 'the true count' },
  { town: 'Las Vegas', rules: LAS_VEGAS, bets: TRUE_COUNT_BETS, decks: 'the true count' },
];

/** What each town is worth to three players, dealt as in the game, with and without company. */
export const towns: Study = {
  name: 'towns',
  seed: 3,
  run: async (bench) => {
    const rounds = bench.many(40e6, 10_000);
    const rows = [];
    for (const { town, rules, bets } of TOWNS) {
      for (const others of [0, 2, 4]) {
        const play = (skill: Partial<Skill>) =>
          bench.rounds({
            setting: { rules, smallestBet: dollars(1), others },
            skill: { ...PERFECT, ...skill },
            rounds,
          });
        const flat = await play({ plays: 'chart', bets: FLAT });
        const table = await play({ plays: 'chart', bets });
        const both = await play({ bets });
        rows.push([
          town,
          number(others),
          number(rounds / sum(flat.map(({ shuffles }) => shuffles)), 1),
          percent(measure(flat, WON_PER_BET), 2),
          show(measure(flat, WON_PER_ROUND), 2, 100),
          show(measure(table, WON_PER_ROUND), 2, 100),
          show(measure(both, WON_PER_ROUND), 2, 100),
        ]);
      }
    }
    return table(
      [
        'Town',
        'Other players',
        'Rounds from a shoe',
        "Player's edge, chart alone",
        'Wins per 100 hands: chart alone',
        'With the bet table',
        'With the count-based plays too',
      ],
      rows,
    );
  },
};

/** What the one chart costs in each town, against the published chart for exactly that game. */
export const oneChart: Study = {
  name: 'one-chart',
  seed: 4,
  run: async (bench) => {
    const rows = [];
    for (const { town, rules } of TOWNS) {
      const play = (chart: Skill['chart']) =>
        bench.rounds({
          setting: { rules, smallestBet: dollars(1), others: 0, freshShuffle: true },
          skill: { ...PERFECT, plays: 'chart', bets: FLAT, chart },
          rounds: bench.many(200e6, 100_000),
        });
      const published = await play('published');
      const taught = await play('taught');
      const cost = difference(published, taught, WON_PER_BET);
      rows.push([town, percent(cost, 3)]);
    }
    return table(['Town', 'What the one chart costs, of each bet'], rows);
  },
};
