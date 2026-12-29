import { MONEY_LEVELS } from '../../../src/progress/levels.ts';
import { resultsOf, shareRight } from '../grades.ts';
import { FLAT, taughtBy, type Skill } from '../player.ts';
import { quantile } from '../statistics.ts';
import { chance, number, table, type Study } from '../study.ts';

/**
 * What the report card says about players who are missing one skill, at every level, and how long a
 * level lasts for one who has them all.
 */
export const missingSkills: Study = {
  name: 'missing-skills',
  seed: 13,
  run: async (bench) => {
    const players: [string, (level: number) => Partial<Skill>, from: number][] = [
      ['Everything right', () => ({}), 3],
      ['Misses 1 card in 100', () => ({ misses: 0.01 }), 3],
      ['Never raises the bet', () => ({ bets: FLAT }), 5],
      ['Never divides', () => ({ divides: 'never' }), 6],
      ['Takes every shoe for one deck', () => ({ divides: 'by one deck' }), 7],
      [
        'Never looks at the tray, and divides by one and a half',
        () => ({ divides: 'by one and a half' }),
        7,
      ],
      [
        'The same, but guesses when asked how many decks are left',
        () => ({ divides: 'by a guess' }),
        7,
      ],
      ['Plays the chart alone', () => ({ plays: 'chart' }), 8],
      [
        'The same, but always stands on 16 against a 10',
        () => ({ plays: 'always stands on 16' }),
        8,
      ],
      ['The same, but guesses on 16 against a 10', () => ({ plays: 'guesses on 16' }), 8],
    ];
    const rows = [];
    const lengths = [];
    for (const [name, change, from] of players) {
      for (const level of MONEY_LEVELS) {
        if (level.level < from) continue;
        const skill = { ...taughtBy(level.level), ...change(level.level) };
        const tries = bench.many(20_000, 50);
        const cards = await bench.graded({ level: level.level, skill, tries });
        const { shares, passed, passedOnGrades } = resultsOf(level, cards);
        const shown = (one: number | null) => (one === null ? '' : `${(100 * one).toFixed(1)}%`);
        const right = (which: 'runningCounts' | 'trueCounts' | 'decksLeft') =>
          shown(shareRight(cards.map((card) => card[which])));
        rows.push([
          name,
          number(level.level),
          right('runningCounts'),
          right('trueCounts'),
          right('decksLeft'),
          shown(shares.bets),
          shown(shares.plays),
          chance(passedOnGrades, cards.length),
          chance(passed, cards.length),
        ]);
        if (name !== 'Everything right') continue;
        const hands = cards.map((card) => card.hands);
        lengths.push([
          number(level.level),
          number(level.length.hands),
          ...[0.5, 0.9, 0.95, 0.99].map((part) => number(quantile(hands, part))),
          number(quantile(hands, 1)),
        ]);
      }
    }
    return [
      table(
        [
          'Player',
          'Level',
          'Running counts right',
          'True counts right',
          'Decks left right',
          'Bets right',
          'Plays right, insurance included',
          'Would pass on the three grades alone',
          'Passes',
        ],
        rows,
      ),
      '**How many hands a level takes, for somebody who gets everything right**',
      table(
        [
          'Level',
          'At least',
          'The middle try',
          '9 in 10 take no more than',
          '19 in 20',
          '99 in 100',
          'The longest',
        ],
        lengths,
      ),
    ].join('\n\n');
  },
};
