import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { betForCount } from '../../src/counting/bets.ts';
import { dollars } from '../../src/engine/money.ts';
import { Crew } from './crew.ts';
import { MONEY_LEVELS } from '../../src/progress/levels.ts';
import { putInto } from './results-page.ts';
import { sum } from './statistics.ts';
import { printed, runStudy, STUDIES } from './studies.ts';
import { houseEdge, MAIN, measureEdge, REST, verdict } from './studies/house-edge.ts';
import { betTables, CANDIDATES, untilAhead, untilAheadAgainst } from './studies/bet-tables.ts';
import { allEnded } from './studies/last-night.ts';
import { Bench, chance, SEEDS_EACH, type Workers } from './study.ts';
import {
  MOST_CLIMBS,
  TASKS,
  type Options,
  type Result,
  type Rounds,
  type TaskName,
} from './tasks.ts';

const PAGE = 'docs/research/simulation-results.md';
const run = promisify(execFile);

/**
 * Stands in for a crew in a full run. It writes down what it's asked to do, does a little of the
 * first piece, and hands that in for all of them.
 */
class OneOfEach implements Workers {
  seeds: { first: number; last: number }[] = [];
  /** How many rounds each run asked for. */
  rounds: number[] = [];

  run<Name extends TaskName>(name: Name, options: Options<Name>[]): Promise<Result<Name>[]> {
    for (const one of options) {
      let uses = 1;
      if ('tries' in one) uses = one.tries;
      if ('visits' in one) uses = one.visits;
      // A climb takes seeds from seven places, one for each level.
      if (name === 'playClimbs') {
        expect(uses * options.length).toBeLessThanOrEqual(MOST_CLIMBS);
        uses += (MONEY_LEVELS.length - 1) * MOST_CLIMBS;
      }
      this.seeds.push({ first: one.seed, last: one.seed + uses - 1 });
    }
    this.rounds.push(sum(options.map((one) => ('rounds' in one ? one.rounds : 0))));
    const little = { ...options[0]! };
    if ('tries' in little) little.tries = 1;
    else if ('visits' in little) little.visits = 20;
    else little.rounds = 2_000;
    const result = (TASKS[name] as (options: Options<Name>) => Result<Name>)(little);
    return Promise.resolve(options.map(() => result));
  }
}

function headings(text: string): string[] {
  const lines = text.split('\n');
  return lines.filter((_, line) => lines[line + 1]?.startsWith('| ---'));
}

describe('the small version of every study', () => {
  // One crew for all of them, because starting one takes a while on a slow computer.
  let crew: Crew;
  beforeAll(() => {
    crew = new Crew();
  });
  afterAll(() => crew.close());

  // After a change that's meant to change the numbers, write them down again with
  //   node tools/simulator/cli.ts all --small > tools/simulator/small-results.md
  // and run the full studies again too.
  const written = readFileSync('tools/simulator/small-results.md', 'utf8').split(/^(?=## )/m);
  const heading = ({ name }: { name: string }) => `## ${name}\n`;

  // Each has a test, and so a time limit, of its own. One test for them all took over a minute on
  // a slow computer, and every new study made that worse.
  test.each(STUDIES)('gives the same numbers on every computer: $name', async (study) => {
    const result = `${printed(study, await runStudy(study, crew, 'small'))}\n`;
    expect(result).toBe(written.find((one) => one.startsWith(heading(study))));
  });

  test('is written down once, in the order of the studies, with nothing else around it', () => {
    expect(written.map((one) => one.slice(0, one.indexOf('\n') + 1))).toEqual(STUDIES.map(heading));
  });

  test('is dealt cards that no other study gets', () => {
    expect(new Set(STUDIES.map(({ seed }) => seed)).size).toBe(STUDIES.length);
    expect(new Set(STUDIES.map(({ name }) => name)).size).toBe(STUDIES.length);
  });
});

describe('the full version of every study', () => {
  test('stays with its own seeds, and has a place on the page with the same headings', async () => {
    const page = readFileSync(PAGE, 'utf8');
    for (const study of STUDIES) {
      const crew = new OneOfEach();
      const result = await runStudy(study, crew, 'full');
      const own = study.seed * SEEDS_EACH;
      for (const { first, last } of crew.seeds) {
        expect([study.name, first >= own, last < own + SEEDS_EACH]).toEqual([
          study.name,
          true,
          true,
        ]);
      }
      const there = page
        .split(`<!-- ${study.name} -->`)[1]!
        .split(`<!-- end of ${study.name} -->`)[0]!;
      expect([study.name, ...headings(there)]).toEqual([study.name, ...headings(result)]);
    }
  });

  test('plays at least 100 million hands for each house edge', async () => {
    const crew = new OneOfEach();
    const result = await runStudy(houseEdge, crew, 'full');
    const said = result
      .split('\n')
      .slice(2)
      .map((row) => Number(row.split(' | ')[1]!.replace(',', '')));
    expect(crew.rounds.map((rounds) => rounds / 1e6)).toEqual(said);
    expect(Math.min(...said)).toBeGreaterThanOrEqual(100);
    expect(new Set(MAIN.map(({ rules }) => rules.decks))).toEqual(new Set([1, 2, 4, 6]));
  });
});

describe('the tables', () => {
  test('compare in the direction that they say', async () => {
    const crew = new Crew();
    const section = await runStudy(betTables, crew, 'small');
    await crew.close();
    const rows = section
      .split('\n')
      .slice(2)
      .map((row) => row.split(' | ').map(parseFloat));
    // Each pair is a number, and how much higher it is than the first row's.
    for (const [own, against] of [
      [3, 4],
      [8, 9],
    ] as const) {
      for (const row of rows.slice(1)) {
        expect(Math.abs(row[own]! - rows[0]![own]! - row[against]!)).toBeLessThan(0.11);
      }
      expect(rows.slice(1).some((row) => row[against]! !== 0)).toBe(true);
    }
  });

  test('try the bet tables that they name', () => {
    const bets = CANDIDATES.map(({ bets }) =>
      [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => betForCount(bets, count, 1)).join(' '),
    );
    expect(bets).toEqual([
      '1 1 2 4 8 8 8 8 8 8',
      '1 1 2 3 4 5 6 7 8 8',
      '1 1 2 4 6 8 10 12 12 12',
      '1 1 8 8 8 8 8 8 8 8',
      '1 2 4 8 8 8 8 8 8 8',
      '1 1 2 4 8 16 16 16 16 16',
      '1 1 2 4 6 8 10 10 10 10',
    ]);
  });

  test('refuse a last night that was cut short', () => {
    const decided = [0, dollars(9_999), dollars(1_000_000)];
    const check = (cash: number[]) => () => allEnded(cash, dollars(10_000), dollars(1_000_000));
    expect(check(decided)).not.toThrow();
    expect(check([...decided, dollars(10_000)])).toThrow('1 tries stopped');
  });
});

describe('the house edge', () => {
  test('is compared with every published figure for these games', () => {
    const math = readFileSync('docs/research/counting-math.md', 'utf8');
    const section = math.split('## 1. House edge')[1]!.split('\n## ')[0]!;
    const table = (after: string) =>
      section
        .split(after)[1]!
        .split('\n')
        .filter((line) => /^\| \d \|/.test(line))
        .slice(0, 4)
        .map((line) =>
          line
            .split('|')
            .slice(1, 6)
            .map((cell) => parseFloat(cell.replaceAll('*', ''))),
        );
    const anyTwo = table('Published, from');
    const tenOrEleven = table('**Doubling only on 10 or 11');
    for (const { rules, published } of [...MAIN, ...REST]) {
      const { decks, dealerHitsSoft17, doubleAfterSplit, doubleOn } = rules;
      const rows = doubleOn === 'any-two-cards' ? anyTwo : tenOrEleven;
      const column = 1 + (dealerHitsSoft17 ? 0 : 2) + (doubleAfterSplit ? 1 : 0);
      expect([rules, published]).toEqual([rules, rows.find(([d]) => d === decks)![column]]);
    }
    expect(MAIN.length + REST.length).toBe(17);
  });

  test('counts as close enough only when the margin leaves no doubt', () => {
    const judged = [
      verdict(0.02, 0.005),
      verdict(-0.02, 0.005),
      verdict(0.02, 0.02),
      verdict(-0.04, 0.02),
      verdict(0.05, 0.01),
      verdict(-0.05, 0.01),
    ];
    expect(judged).toEqual(['Yes', 'Yes', 'Too close to call', 'Too close to call', 'No', 'No']);
  });

  test('is close to the published one, even in a short run', async () => {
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

  test('is left alone when a study has no place in it, or only half of one', () => {
    const half = [page.replace('<!-- one -->', ''), page.replace('<!-- end of one -->', '')];
    expect(() => putInto(page, 'three', 'new')).toThrow('no place for three');
    for (const broken of half)
      expect(() => putInto(broken, 'one', 'new')).toThrow('no place for one');
  });

  test('gets every study from one command, but never a small run', async () => {
    const folder = mkdtempSync(path.join(tmpdir(), 'simulator-'));
    const copy = path.join(folder, 'page.md');
    writeFileSync(copy, readFileSync(PAGE));
    const simulate = (...args: string[]) =>
      run(process.execPath, ['tools/simulator/cli.ts', 'one-chart', 'levels', '--small', ...args]);
    await simulate('--write', '--page', copy);
    const written = readFileSync(copy, 'utf8');
    rmSync(folder, { recursive: true });
    const small = readFileSync('tools/simulator/small-results.md', 'utf8');
    for (const study of ['one-chart', 'levels']) {
      const result = small.split(`## ${study}\n\n`)[1]!.split('\n\n')[0]!;
      expect(written).toContain(`<!-- ${study} -->\n\n${result}\n\n<!-- end of ${study} -->`);
    }
    await expect(simulate('--write')).rejects.toThrow('too rough to keep');
  });
});
