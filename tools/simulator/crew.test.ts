import { describe, expect, test } from 'vitest';
import { Crew } from './crew.ts';
import { PERFECT, taughtBy } from './player.ts';
import { LAST_NIGHT } from './levels.ts';
import { Bench } from './study.ts';
import { playClimbs, playGraded, playTries } from './tasks.ts';

/** Plenty for a busy computer. They take a second or two. */
const SLOW = { timeout: 30_000 };

describe('spreading work over the processor cores', () => {
  test(
    'gives the results in the order they were asked for, whoever finishes first',
    SLOW,
    async () => {
      // The longest goes first, so with three workers it finishes last.
      const options = [600, 5, 60, 1].map((tries, seed) => ({
        level: 6,
        skill: taughtBy(6),
        tries,
        seed: 1_000 * seed,
      }));
      const alone = options.map(playGraded);
      for (const workers of [1, 3]) {
        const crew = new Crew(workers);
        const together = await crew.run('playGraded', options);
        await crew.close();
        expect(together).toEqual(alone);
      }
    },
  );

  test('says so when something goes wrong, instead of waiting forever', async () => {
    const crew = new Crew(2);
    const run = crew.run('playGraded', [{ level: 99, skill: PERFECT, tries: 1, seed: 1 }]);
    await expect(run).rejects.toThrow("There's no level 99");
    await crew.close();
  });

  test('cuts tries into pieces without changing any of them', SLOW, async () => {
    const night = {
      setting: LAST_NIGHT,
      skill: PERFECT,
      cash: LAST_NIGHT.startsWith,
      goal: LAST_NIGHT.goal,
      mostRounds: 50,
      tries: 450,
    };
    // 450 of them, so that some pieces have two and some have three.
    const seed = 7_000_000;
    const visits = { level: 6, skill: { ...taughtBy(6), misses: 0.05 }, tries: 450 };
    const climbs = { grades: 'top grades' as const, tries: 450 };
    const crew = new Crew(2);
    const bench = new Bench(crew, 7, 'small');
    const inPieces = [bench.tries(night), bench.graded(visits), bench.climbs(climbs)];
    const results = await Promise.all(inPieces);
    await crew.close();
    // Each try is played by itself here, and has to be a different one.
    const alone = Array.from({ length: 450 }, (_, one) =>
      playGraded({ ...visits, tries: 1, seed: seed + one }),
    ).flat();
    expect(results[1]).toEqual(alone);
    expect(new Set(alone.map((card) => JSON.stringify(card))).size).toBeGreaterThan(400);
    expect(results[0]).toEqual(playTries({ ...night, seed }));
    expect(results[2]).toEqual(playClimbs({ ...climbs, seed }));
  });
});
