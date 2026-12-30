import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { betTableFor } from '../../src/counting/bets.ts';
import { exactNumbers, TAUGHT_NUMBERS } from '../../src/counting/count-plays.ts';
import { LAS_VEGAS } from '../../src/engine/rules.ts';
import { sixToFiveCosts } from '../../src/progress/six-to-five.ts';
import { describe as named } from './studies/house-edge.ts';
import { everyRules } from './studies/every-table.ts';
import { PUBLISHED } from './studies/six-to-five.ts';

/**
 * What Free Play tells people has to be what was measured. The full runs are on the page of results,
 * and these read them there.
 */
const PAGE = readFileSync('docs/research/simulation-results.md', 'utf8');
const MATH = readFileSync('docs/research/counting-math.md', 'utf8');
const DECKS = [1, 2, 4, 6] as const;

/** The rows of a study on the page, cell by cell, without the headings. */
function rowsOf(study: string): string[][] {
  const there = PAGE.split(`<!-- ${study} -->`)[1]!.split(`<!-- end of ${study} -->`)[0]!;
  return there
    .split('\n')
    .filter((line) => line.startsWith('| ') && !/^\| (?:---|Game|Decks) /.test(line))
    .map((line) => line.split(' | ').map((cell) => cell.replace(/^\| | \|$/g, '').trim()));
}

/** Such as "+0.36 ± 0.05%". */
function measured(cell: string): { value: number; margin: number } {
  const [value, margin] = cell.split(' ± ').map(parseFloat);
  return { value: value!, margin: margin! };
}

describe('the bet tables of Free Play', () => {
  test('raise at a count where the player is ahead, at every table that can be picked', () => {
    const rows = rowsOf('every-table');
    const behind: string[] = [];
    let tables = 0;
    for (const rules of DECKS.flatMap((decks) => everyRules(decks))) {
      const pays = rules.blackjackPays.replaceAll('-', ' ');
      const row = rows.find(([game, what]) => game === named(rules) && what === pays)!;
      const { steps } = betTableFor(rules);
      // The counts begin at 0, after the two cells that say which table it is.
      const at = (count: number) => measured(row[2 + count]!);
      for (const { from } of steps.slice(1)) {
        const { value, margin } = at(from);
        if (value + margin < 0) behind.push(`${named(rules)}, ${pays}: ${value} at +${from}`);
      }
      // And never so late that it's far ahead for a whole count before that.
      expect([named(rules), pays, at(steps[1]!.from - 1).value < 0.75]).toEqual([
        named(rules),
        pays,
        true,
      ]);
      tables += 1;
    }
    expect(behind).toEqual([]);
    expect(tables).toBe(64);
  });
});

describe('the numbers for the count-based plays', () => {
  test('are where standing and insurance begin to pay, for exactly that many decks', () => {
    const rows = rowsOf('count-plays');
    const wrong: string[] = [];
    let plays = 0;
    for (const decks of DECKS) {
      for (const dealer of ['H17', 'S17']) {
        const rules = { ...LAS_VEGAS, decks, dealerHitsSoft17: dealer === 'H17' };
        const { plays: numbers, insureFrom } = exactNumbers(rules);
        const all = [
          { name: 'Taking insurance', from: insureFrom },
          ...numbers.map(({ total, against, from }) => ({
            name: `Standing on ${total} against ${against}`,
            from,
          })),
        ];
        for (const { name, from } of all) {
          const row = rows.find(([game, play]) => game === `${decks}, ${dealer}` && play === name)!;
          // The counts begin at −2, after the two cells that say what it's about.
          const before = measured(row[4 + from - 1]!);
          const after = row.slice(4 + from).flatMap((cell) => (cell ? [measured(cell)] : []));
          // A point sooner it isn't worth it yet, or not by more than half a percent of the bet. And
          // from there on it's never worse by more than a fifth of a percent, which is as good as even.
          if (before.value - before.margin > 0.5) wrong.push(`${row[0]} ${name}: too late`);
          const costs = after.some(({ value, margin }) => value + margin < -0.2);
          if (costs) wrong.push(`${row[0]} ${name}: too soon`);
          plays += 1;
        }
      }
    }
    // Reno's. It's half a percent of the bet, once in 1,700 hands, and level 8 teaches it.
    expect(wrong).toEqual(['2, H17 Standing on 12 against 2: too soon']);
    expect(plays).toBe(4 * 2 * 5);
  });

  test('that are taught are clearly wrong for three plays with one deck, one with two, and no others', () => {
    const rows = rowsOf('count-plays');
    /** What standing where the taught number says so costs, at worst, in percent of the bet. */
    const worst = (decks: number, name: string, from: number) => {
      const all = rows.filter(([game, play]) => game!.startsWith(`${decks},`) && play === name);
      const costs = all.flatMap((row) =>
        row.slice(4 + from).flatMap((cell) => (cell ? [measured(cell)] : [])),
      );
      return Math.min(...costs.map(({ value, margin }) => value + margin));
    };
    const wrong = DECKS.flatMap((decks) =>
      TAUGHT_NUMBERS.plays.flatMap(({ total, against, from }) =>
        worst(decks, `Standing on ${total} against ${against}`, from) < -0.2
          ? [`${decks}: ${total} against ${against}`]
          : [],
      ),
    );
    expect(wrong).toEqual(['1: 12 against 3', '1: 12 against 2', '2: 12 against 2']);
    // Insurance is the other way around: there's something to win before the taught number.
    const early = rows.filter(([, play]) => play === 'Taking insurance');
    const wins = early.map((row) => [row[0], measured(row[4 + 2]!).value > 0]);
    expect(wins.filter(([, pays]) => pays)).toEqual([
      ['1, H17', true],
      ['1, S17', true],
    ]);
  });
});

test('what 6 to 5 costs is what was measured, and that’s what’s published', () => {
  const rows = rowsOf('six-to-five');
  expect(rows.map(([decks]) => Number(decks))).toEqual([...DECKS]);
  for (const [decks, published, cost] of rows) {
    const number = Number(decks) as (typeof DECKS)[number];
    expect(sixToFiveCosts(number)).toBe(measured(cost!).value);
    expect(Number(published)).toBe(PUBLISHED[number]);
    expect(Math.abs(measured(cost!).value - Number(published))).toBeLessThan(0.02);
    // And the sources say so, where they're listed.
    expect(MATH).toContain(
      ['1.37 for one deck', '1.367 for two', '1.360 for four', '1.358 for six'][
        DECKS.indexOf(number)
      ]!,
    );
  }
});
