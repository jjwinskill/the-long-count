import { isBroke } from '../game.ts';
import { MONEY_LEVELS, nextMinimum } from '../../../src/progress/levels.ts';
import { barePass, montagePays, topGrades } from '../../../src/progress/montage.ts';
import { always, taughtBy, type Skill } from '../player.ts';
import { measure, quantile, WON_PER_ROUND } from '../statistics.ts';
import { chance, money, number, table, type Study } from '../study.ts';
import type { ClimbsOptions } from '../tasks.ts';

/** One visit to each level with its minimum cash, and nothing more. */
export const levels: Study = {
  name: 'levels',
  seed: 10,
  run: async (bench) => {
    const rows = [];
    for (const level of MONEY_LEVELS) {
      const visit = async (skill: Skill) => {
        const { cash } = await bench.tries({
          setting: level,
          skill,
          cash: level.minimumCash,
          mostRounds: level.length.hands,
          tries: bench.many(100_000, 200),
        });
        const broke = cash.filter((end) => isBroke(end, level)).length;
        return { cash, broke: chance(broke, cash.length, 2) };
      };
      const taught = await visit(taughtBy(level.level));
      const reckless = await visit({ ...taughtBy(level.level), bets: always(8) });
      const ahead = taught.cash.filter((end) => end > level.minimumCash).length;
      rows.push([
        number(level.level),
        money(level.minimumCash),
        number(level.length.hands),
        [0.05, 0.5, 0.95].map((part) => money(quantile(taught.cash, part))).join(', '),
        chance(ahead, taught.cash.length),
        taught.broke,
        reckless.broke,
      ]);
    }
    return table(
      [
        'Level',
        'Enters with',
        'Hands',
        'Leaves the table with: a bad night, a middling one, a good one',
        'Leaves ahead',
        'Goes broke',
        'Goes broke betting 8 at every count',
      ],
      rows,
    );
  },
};

/** What each montage pays, and how much play that stands for. */
export const montages: Study = {
  name: 'montages',
  seed: 11,
  run: async (bench) => {
    const rows = [];
    for (const level of MONEY_LEVELS) {
      const bare = montagePays(level, barePass(level));
      const top = montagePays(level, topGrades(level));
      // The skills it takes to earn anything at all: from level 5 on, betting with the count.
      const skill = taughtBy(Math.max(5, level.level));
      const chunks = await bench.rounds({
        setting: level,
        skill,
        rounds: bench.many(20e6, 10_000),
      });
      const won = measure(chunks, WON_PER_ROUND);
      const perHundred = 100 * won.value * level.smallestBet;
      rows.push([
        number(level.level),
        money(bare),
        money(top),
        money(nextMinimum(level)),
        `$${number(perHundred / 100, 2)} ± ${number(won.margin * level.smallestBet, 2)}`,
        perHundred > 0 ? number(Math.round(bare / perHundred) * 100) : 'Loses',
      ]);
    }
    return table(
      [
        'After level',
        'A bare pass earns',
        'Top grades earn',
        'Next minimum',
        'What a counter really wins there per 100 hands',
        'Hands the bare pass stands for',
      ],
      rows,
    );
  },
};

/** The whole way up, many times over, with real luck at every table. */
export const climb: Study = {
  name: 'climb',
  seed: 12,
  run: async (bench) => {
    const rows = [];
    const ways: [ClimbsOptions['grades'], string][] = [
      ['bare pass', 'A bare pass every time'],
      ['top grades', 'Top grades every time'],
    ];
    for (const [grades, name] of ways) {
      const climbs = await bench.climbs({ grades, tries: bench.many(20_000, 100) });
      MONEY_LEVELS.forEach((level, index) => {
        const cash = climbs.map(({ arrivesWith }) => arrivesWith[index]!);
        const least = nextMinimum(level);
        const next = level.level + 1;
        rows.push([
          name,
          next === 10 ? '10, Calloway’s' : number(next),
          money(least),
          money(quantile(cash, 0)),
          money(quantile(cash, 0.5)),
          money(quantile(cash, 0.95)),
          chance(cash.filter((amount) => amount >= least).length, cash.length, 0),
        ]);
      });
      const broke = climbs.filter(({ wentBroke }) => wentBroke.length > 0).length;
      rows.push([name, 'Went broke on the way', '', '', '', '', chance(broke, climbs.length, 1)]);
    }
    return table(
      [
        'Report card',
        'Arrives at level',
        'Has to have',
        'Least',
        'Middle',
        'A lucky one',
        'Has enough',
      ],
      rows,
    );
  },
};
