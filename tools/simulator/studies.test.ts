import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Crew } from './crew.ts';
import { putInto } from './results-page.ts';
import { sum } from './statistics.ts';
import { printed, runStudy, STUDIES } from './studies.ts';
import { MAIN, measureEdge } from './studies/house-edge.ts';
import { untilAhead, untilAheadAgainst } from './studies/bet-tables.ts';
import { Bench, chance } from './study.ts';
import type { Rounds } from './tasks.ts';

const A_MINUTE = 60_000;

describe('the small version of every study', () => {
  // After a change that's meant to change the numbers, write them down again with
  //   node tools/simulator/cli.ts all --small > tools/simulator/small-results.md
  // and run the full studies again too.
  test(
    'gives the same numbers on every computer, within a minute',
    { timeout: A_MINUTE },
    async () => {
      const crew = new Crew();
      let output = '';
      for (const study of STUDIES)
        output += `${printed(study, await runStudy(study, crew, 'small'))}\n`;
      await crew.close();
      expect(output).toBe(readFileSync('tools/simulator/small-results.md', 'utf8'));
    },
  );

  test('is dealt cards that no other study gets', () => {
    expect(new Set(STUDIES.map(({ seed }) => seed)).size).toBe(STUDIES.length);
    expect(new Set(STUDIES.map(({ name }) => name)).size).toBe(STUDIES.length);
  });
});

describe('the house edge', () => {
  test('is close to the published one, even in a short run', { timeout: A_MINUTE }, async () => {
    const crew = new Crew();
    const bench = new Bench(crew, 1964, 'small');
    const off = [];
    for (const { rules, published } of MAIN) {
      off.push((await measureEdge(bench, rules, 1_000_000)).value - published);
    }
    await crew.close();
    // The margin of error is about 0.23 for one game, and 0.1 for the average of five.
    expect(Math.max(...off.map(Math.abs))).toBeLessThan(0.25);
    expect(Math.abs(sum(off) / off.length)).toBeLessThan(0.12);
  });
});

describe('hands until skill beats luck', () => {
  // Ten rounds each, a little different so that there's a margin.
  const wins = (each: number, usualSwing: number): Rounds[] =>
    [0.9, 1.1].map((part) => {
      const squared = 10 * (usualSwing ** 2 + each ** 2);
      return { rounds: 10, bet: 10, won: 10 * each * part, squared, shuffles: 1, byCount: {} };
    });

  test('is when the average win has caught up with the usual swing', () => {
    // A swing of 3 a round, and 0.03 won a round: after 10,000 rounds both are 300.
    const ours = wins(0.03, 3);
    expect(untilAhead(ours)).toMatch(/^10\.0 ± /);
    // Twice the win at the same swing takes a quarter of the hands.
    const better = wins(0.06, 3);
    expect(untilAhead(better)).toMatch(/^2\.5 ± /);
    expect(untilAheadAgainst(better, ours)).toMatch(/^-75 ± /);
    expect(untilAheadAgainst(ours, better)).toMatch(/^\+300 ± /);
  });

  test('never comes for someone who loses on average', () => {
    const loser = wins(-0.03, 3);
    expect([untilAhead(loser), untilAheadAgainst(loser, wins(0.03, 3))]).toEqual([
      'Never',
      'Never',
    ]);
  });
});

describe('how often something happened', () => {
  test('has a margin, except when it almost never or almost always did', () => {
    const chances = [0, 1, 1_000, 3_999, 4_000].map((times) => chance(times, 4_000));
    expect(chances).toEqual([
      '0 in 4,000',
      '1 in 4,000',
      '25.0 ± 1.4%',
      '3,999 in 4,000',
      '4,000 in 4,000',
    ]);
  });
});

describe('the page of results', () => {
  const page =
    'Before\n<!-- one -->\n\nold\n\n<!-- end of one -->\nAfter\n<!-- two -->\n<!-- end of two -->\n';

  test("gets a study's tables in that study's place, and nothing else changes", () => {
    const once = putInto(page, 'one', 'new');
    expect(once).toBe(page.replace('old', 'new'));
    expect(putInto(once, 'two', 'more')).toBe(
      once.replace('<!-- two -->\n', '<!-- two -->\n\nmore\n\n'),
    );
  });

  test('is left alone when it has no place for a study', () => {
    expect(() => putInto(page, 'three', 'new')).toThrow('no place for three');
  });
});
