import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { dollars } from '../../src/engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../../src/engine/rules.ts';
import { checksAt } from '../../src/progress/count-check.ts';
import { findLevel, LAST_NIGHT, LEVELS, nextMinimum } from './levels.ts';
import { barePass, cashAfterMontage, montagePays, topGrades } from './montage.ts';

describe('a montage', () => {
  test('pays the step to the next minimum for a bare pass, and twice that for top grades', () => {
    const pays = LEVELS.map((level) => [
      montagePays(level, barePass(level)) / 100,
      montagePays(level, topGrades(level)) / 100,
    ]);
    expect(pays).toEqual([
      [300, 600],
      [500, 1_000],
      [1_000, 2_000],
      [3_000, 6_000],
      [5_000, 10_000],
      [10_000, 20_000],
      [180_000, 360_000],
    ]);
  });

  test('pays in between for grades in between, and every grade counts the same', () => {
    // Level 6 passes at 90%, 85% and 95%, and its step is $3,000.
    const pay = (counts: number, bets: number, plays: number) =>
      montagePays(findLevel(6), { counts, bets, plays }) / 100;
    // One perfect grade out of three is a third of the way from $3,000 to $6,000.
    expect([pay(1, 0.85, 0.95), pay(0.9, 1, 0.95), pay(0.9, 0.85, 1)]).toEqual([
      4_000, 4_000, 4_000,
    ]);
    expect(pay(0.95, 0.925, 0.975)).toBe(4_500);
    // Bets aren't graded at level 4, so there each of the other two is half.
    expect(montagePays(findLevel(4), { counts: 1, bets: null, plays: 0.95 })).toBe(dollars(750));
  });

  test('always gets a player to the next minimum, whatever happened at the table', () => {
    const level = findLevel(8);
    const bare = barePass(level);
    const after = [0, 4_000, 10_000, 11_000].map((cash) =>
      cashAfterMontage(level, bare, dollars(cash)),
    );
    expect(after).toEqual([20_000, 20_000, 20_000, 21_000].map(dollars));
  });
});

describe('the levels', () => {
  test('are the ones in the design, down to the money', () => {
    const design = readFileSync('docs/game-design.md', 'utf8');
    const rows = (section: string) =>
      design
        .split(`## ${section}\n`)[1]!
        .split('\n## ')[0]!
        .split('\n')
        .filter((line) => /^\| \d+( (and|to) \d+)? \|/.test(line))
        .map((line) => line.split('|').map((cell) => cell.trim()));
    const towns = new Map<Rules, string>([
      [HOT_SPRINGS, 'Hot Springs club'],
      [RENO, 'Reno casino'],
      [LAS_VEGAS, 'Las Vegas Strip'],
    ]);
    const played = rows('Levels').map(([, ...cells]) => [0, 1, 2, 4].map((cell) => cells[cell]));
    expect(played.slice(2)).toEqual([
      ...LEVELS.map(({ level, rules, others }) => [
        String(level),
        towns.get(rules),
        String(rules.decks),
        String(others),
      ]),
      ['10', "Calloway's casino", String(LAST_NIGHT.rules.decks), String(LAST_NIGHT.others)],
    ]);
    expect(design).toContain('about 40 hands early and 60 later');
    expect(LEVELS.map(({ hands }) => hands)).toEqual([40, 40, 40, 60, 60, 60, 60]);

    // "5 to 7" in the design is three levels here.
    const marks = rows('Grades and passing').flatMap(([, levels, ...cells]) => {
      const [first, last] = levels!.split(/ to | and /).map(Number);
      const share = (cell: string) => (cell === 'Not graded' ? null : parseInt(cell) / 100);
      const [counts, bets, plays] = cells.map(share);
      return Array.from({ length: (last ?? first!) - first! + 1 }, () => ({ counts, bets, plays }));
    });
    expect(marks.slice(2, 9)).toEqual(LEVELS.map(({ passMarks }) => passMarks));
    expect(design).toContain('from $200,000 to $750,000');
    expect(design).toContain('for the final $250,000');
    expect([LAST_NIGHT.startsWith, LAST_NIGHT.goal]).toEqual([750_000, 1_000_000].map(dollars));
    // "1 hand in 3 in level 6, 1 in 4 in levels 7 and 8" and so on, in the section on count checks.
    const asks = design.split('- **How often')[1]!.split('\n')[0]!;
    expect(asks).toContain('every hand in levels 2 to 4; every other hand in level 5');
    expect(asks).toContain(
      '1 hand in 3 in level 6, 1 in 4 in levels 7 and 8, and 1 in 5 from level 9',
    );
    expect(LEVELS.map(({ level }) => checksAt(level)!.every)).toEqual([1, 1, 2, 3, 4, 4, 5]);
    const money = (cents: number) => `$${(cents / 100).toLocaleString('en-US')}`;
    const paid = rows('Money').map((cells) => cells.slice(1, 6));
    expect(paid.slice(1)).toEqual([
      ...LEVELS.map((level) => [
        String(level.level),
        money(level.smallestBet),
        money(level.minimumCash),
        money(nextMinimum(level) - level.minimumCash),
        money(2 * (nextMinimum(level) - level.minimumCash)),
      ]),
      ['10', money(LAST_NIGHT.smallestBet), money(LAST_NIGHT.minimumCash), '', ''],
    ]);
  });
});
