import { gradesOf, shareRight, type Grades } from '../grades.ts';
import { taughtBy, type Skill } from '../player.ts';
import { chance, number, table, type Study } from '../study.ts';

/** A report card where the true counts are also judged by themselves: asked for, and half right. */
export function passesWithALineOfItsOwn(level: number, card: Grades): boolean {
  const { right, asked } = card.trueCounts;
  return gradesOf(level, [card]).passed === 1 && asked > 0 && right >= asked / 2;
}

/**
 * The checks that ask for the true count: how many there are in a visit, whether a player who gives
 * the running count instead gets them right, and what that does to the report card.
 */
export const trueCounts: Study = {
  name: 'true-counts',
  seed: 15,
  run: async (bench) => {
    const players: [string, Partial<Skill>][] = [
      ['Everything right', {}],
      ['Gives the running count', { divides: 'never' }],
      ['Gives the running count, and misses 1 card in 100', { divides: 'never', misses: 0.01 }],
      ['Misses 1 card in 100', { misses: 0.01 }],
    ];
    const rows = [];
    for (const [name, change] of players) {
      for (const level of [6, 7, 8, 9]) {
        const skill = { ...taughtBy(level), ...change };
        const cards = await bench.graded({ level, skill, tries: bench.many(20_000, 50) });
        const times = cards.map((card) => card.trueCounts);
        const asked = times.reduce((sum, one) => sum + one.asked, 0);
        const right = shareRight(times);
        const often = (is: (card: Grades) => boolean) =>
          chance(cards.filter(is).length, cards.length);
        rows.push([
          name,
          String(level),
          number(asked / cards.length, 1),
          often((card) => card.trueCounts.asked === 0),
          right === null ? '' : `${number(100 * right, 1)}%`,
          often((card) => gradesOf(level, [card]).passed === 1),
          often((card) => passesWithALineOfItsOwn(level, card)),
        ]);
      }
    }
    return table(
      [
        'Player',
        'Level',
        'True counts asked for, in a visit',
        'Visits without any',
        'Of those, right',
        'Passes',
        'Passes, if half the true counts have to be right',
      ],
      rows,
    );
  },
};
