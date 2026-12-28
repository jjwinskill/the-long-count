import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Crew } from './crew.ts';
import { putInto } from './results-page.ts';
import { sum } from './statistics.ts';
import { printed, runStudy, STUDIES } from './studies.ts';
import { MAIN, measureEdge } from './studies/house-edge.ts';
import { Bench } from './study.ts';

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
