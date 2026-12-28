import { describe, expect, test } from 'vitest';
import { Crew } from './crew.ts';
import { PERFECT, taughtBy } from './player.ts';
import { LAST_NIGHT } from './levels.ts';
import { Bench } from './study.ts';
import { playGraded, playTries } from './tasks.ts';

describe('spreading work over the processor cores', () => {
  test('gives the results in the order they were asked for, whoever finishes first', async () => {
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
  });

  test('says so when something goes wrong, instead of waiting forever', async () => {
    const crew = new Crew(2);
    const run = crew.run('playGraded', [{ level: 99, skill: PERFECT, tries: 1, seed: 1 }]);
    await expect(run).rejects.toThrow("There's no level 99");
    await crew.close();
  });

  test('cuts tries into pieces without changing any of them', async () => {
    const night = {
      setting: LAST_NIGHT,
      skill: PERFECT,
      cash: LAST_NIGHT.startsWith,
      goal: LAST_NIGHT.goal,
      mostRounds: 50,
      tries: 450,
    };
    const crew = new Crew(2);
    const inPieces = await new Bench(crew, 7, 'small').tries(night);
    await crew.close();
    expect(inPieces).toEqual(playTries({ ...night, seed: 7_000_000 }));
  });
});
