import { dollars } from '../../../src/engine/money.ts';
import { FLAT, PERFECT } from '../player.ts';
import { measure, share, sum, WON_PER_BET } from '../statistics.ts';
import { percent, table, type Study } from '../study.ts';
import { FURTHEST_COUNT } from '../tasks.ts';
import { TOWNS } from './towns.ts';

/** What each count is worth, and how often it comes up. */
export const counts: Study = {
  name: 'counts',
  seed: 5,
  run: async (bench) => {
    const sections = [];
    for (const { town, rules } of TOWNS) {
      const by = rules.decks === 1 ? 'running' : 'true';
      const rounds = bench.many(200e6, 20_000);
      const chunks = await bench.rounds({
        setting: { rules, smallestBet: dollars(1), others: 0 },
        skill: { ...PERFECT, plays: 'chart', bets: FLAT },
        rounds,
        byCount: by,
      });
      const rows = [];
      for (let count = -FURTHEST_COUNT; count <= FURTHEST_COUNT; count++) {
        const here = chunks.map(
          ({ byCount }) => byCount[count] ?? { rounds: 0, bet: 0, won: 0, squared: 0 },
        );
        const times = sum(here.map((one) => one.rounds));
        if (times === 0) continue;
        let name = count > 0 ? `+${count}` : String(count);
        if (count === FURTHEST_COUNT) name += ' or higher';
        if (count === -FURTHEST_COUNT) name += ' or lower';
        rows.push([
          name,
          `${(100 * share(times, rounds).value).toFixed(1)}%`,
          percent(measure(here, WON_PER_BET), 2),
        ]);
      }
      const title = by === 'running' ? 'Running count' : 'True count';
      sections.push(`**${town}**\n\n${table([title, 'Share of hands', "Player's edge"], rows)}`);
    }
    return sections.join('\n\n');
  },
};
