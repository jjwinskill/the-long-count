import { gradesOf, shareRight } from '../grades.ts';
import { LEVELS } from '../levels.ts';
import { FLAT, taughtBy, type Skill } from '../player.ts';
import { chance, table, type Study } from '../study.ts';

/** What the report card says about players who are missing one skill, at every level. */
export const missingSkills: Study = {
  name: 'missing-skills',
  seed: 13,
  run: async (bench) => {
    const players: [string, (level: number) => Partial<Skill>, from: number][] = [
      ['Everything right', () => ({}), 3],
      ['Misses 1 card in 100', () => ({ misses: 0.01 }), 3],
      ['Never raises the bet', () => ({ bets: FLAT }), 5],
      ['Never divides', () => ({ divides: 'never' }), 6],
      ['Plays the chart alone', () => ({ plays: 'chart' }), 8],
    ];
    const rows = [];
    for (const [name, change, from] of players) {
      for (const { level } of LEVELS) {
        if (level < from) continue;
        const skill = { ...taughtBy(level), ...change(level) };
        const cards = await bench.graded({ level, skill, tries: bench.many(20_000, 50) });
        const { shares, passed } = gradesOf(level, cards);
        const shown = (one: number | null) => (one === null ? '' : `${(100 * one).toFixed(1)}%`);
        const right = (which: 'runningCounts' | 'trueCounts' | 'decksLeft') =>
          shown(shareRight(cards.map((card) => card[which])));
        rows.push([
          name,
          String(level),
          right('runningCounts'),
          right('trueCounts'),
          right('decksLeft'),
          shown(shares.bets),
          shown(shares.plays),
          chance(passed, cards.length),
        ]);
      }
    }
    return table(
      [
        'Player',
        'Level',
        'Running counts right',
        'True counts right',
        'Decks left right',
        'Bets right',
        'Plays right, insurance included',
        'Passes',
      ],
      rows,
    );
  },
};
