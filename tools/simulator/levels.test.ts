import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../src/engine/rules.ts';
import { AIDS } from '../../src/progress/aids.ts';
import { COUNT_FACTS } from '../../src/progress/count-facts.ts';
import {
  LAST_NIGHT,
  LEVELS,
  nextMinimum,
  type AnyLevel,
  type LevelAid,
  type LevelPace,
  type Place,
} from '../../src/progress/levels.ts';
import { ONE_IN_EACH_TOWN } from './studies/going-broke.ts';
import { COUNTS } from './tasks.ts';

/** The page itself is what's compared, so that neither can change without the other. */
const design = readFileSync('docs/game-design.md', 'utf8');
const everyLevel: AnyLevel[] = [...LEVELS, LAST_NIGHT];

/** The rows of the table in one section. "5 to 7" and "9 and 10" become a row for each level. */
function rowsFor(section: string): Map<number, string[]> {
  const rows = design
    .split(`## ${section}\n`)[1]!
    .split('\n## ')[0]!
    .split('\n')
    .filter((line) => /^\| \d+( (and|to) \d+)? \|/.test(line))
    .map((line) =>
      line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim()),
    );
  return new Map(
    rows.flatMap(([levels, ...cells]) => {
      const [first, last] = levels!.split(/ to | and /).map(Number);
      const numbers = Array.from({ length: (last ?? first!) - first! + 1 }, (_, at) => first! + at);
      return numbers.map((level): [number, string[]] => [level, cells]);
    }),
  );
}

const money = (cents: number) => `$${(cents / 100).toLocaleString('en-US')}`;

test('the levels are played where, against whom and how fast the design says', () => {
  const places: Record<Place, string> = {
    kitchen: "Earl's kitchen table",
    club: 'Hot Springs club',
    reno: 'Reno casino',
    stripCasino: 'Las Vegas Strip',
    calloways: "Calloway's casino",
  };
  const paces: Record<LevelPace, RegExp> = {
    tap: /^Waits for a tap$/,
    slow: /^Slow, /,
    medium: /^Medium$/,
    brisk: /^Brisk$/,
    full: /^Full$/,
  };
  const rows = rowsFor('Levels');
  for (const { level, place, rules, others, pace } of everyLevel) {
    const [where, decks, , seats, speed] = rows.get(level)!;
    expect([level, where, decks, seats]).toEqual([
      level,
      places[place],
      String(rules.decks),
      String(others),
    ]);
    expect(speed).toMatch(paces[pace]);
  }
  const towns = LEVELS.map(({ rules }) => [HOT_SPRINGS, RENO, LAS_VEGAS].indexOf(rules));
  expect(towns).toEqual([0, 0, 0, 0, 0, 1, 1, 1, 2]);
  expect(LAST_NIGHT.rules).toBe(LAS_VEGAS);
  expect(everyLevel.map(({ watched }) => watched)).toEqual(
    everyLevel.map(({ level }) => level >= 7),
  );
  expect(design).toContain('It starts in level 7');
});

test('the levels last as long as the design says', () => {
  expect(design).toContain(
    'about 40 hands at levels 1 to 5, and again at 7 and 8, and 60 at levels 6 and 9',
  );
  expect(LEVELS.map(({ length }) => length.hands)).toEqual([40, 40, 40, 40, 40, 60, 40, 40, 60]);
  expect(design).toContain(
    'at least 10 count checks, or 20 at level 8, 40 plays and, where bets are graded, 30 bets',
  );
  for (const { level, length } of LEVELS) {
    expect(length).toMatchObject({ checks: level === 8 ? 20 : 10, plays: 40, bets: 30 });
  }
});

test('the levels take each aid away when the design says', () => {
  const said = (cell: string): LevelAid | undefined => {
    const settings: [RegExp, LevelAid][] = [
      [/^Always.*, then request$/, 'always, then on request'],
      [/^Always/, 'always'],
      [/^Request$/, 'on request'],
      // One that hasn't been introduced yet isn't there either.
      [/^(Gone|Not yet)$/, 'gone'],
    ];
    return settings.find(([words]) => words.test(cell))?.[1];
  };
  const rows = rowsFor('Aids');
  for (const { level, aids } of everyLevel) {
    const cells = rows.get(level)!;
    expect([level, ...AIDS.map((aid) => aids[aid])]).toEqual([
      level,
      ...AIDS.map((_, column) => said(cells[column]!)),
    ]);
  }
});

test('the levels are passed at the marks in the design', () => {
  const share = (cell: string) => (cell === 'Not graded' ? null : parseInt(cell) / 100);
  const rows = rowsFor('Grades and passing');
  for (const { level, passMarks } of everyLevel) {
    const [counts, bets, plays] = rows.get(level)!.map(share);
    expect([level, passMarks]).toEqual([level, { counts, bets, plays }]);
  }
});

test('the levels ask for the count as often as the design says', () => {
  const asks = design.split('- **How often')[1]!.split('\n')[0]!;
  expect(asks).toContain('every hand in levels 2 to 4; every other hand in level 5');
  expect(asks).toContain(
    '1 hand in 3 in level 6, 1 in 4 in level 7, every other one in level 8, and 1 in 5 from level 9',
  );
  expect(everyLevel.map(({ checks }) => checks && checks.every)).toEqual([
    null,
    1,
    1,
    1,
    2,
    3,
    4,
    2,
    5,
    5,
  ]);
});

test('the levels have the bets, the cash and the montages of the design', () => {
  const rows = rowsFor('Money');
  for (const level of LEVELS) {
    const cells = rows.get(level.level)!;
    if (level.money === 'matchsticks') {
      expect([level.level, ...cells]).toEqual([level.level, 'Matchsticks', 'None', '', '']);
      expect(level.minimumCash).toBe(0);
      continue;
    }
    const step = nextMinimum(level) - level.minimumCash;
    const amounts = [level.smallestBet, level.minimumCash, step, 2 * step];
    expect([level.level, ...cells]).toEqual([level.level, ...amounts.map(money)]);
  }
  expect(rows.get(10)).toEqual([
    money(LAST_NIGHT.smallestBet),
    money(LAST_NIGHT.minimumCash),
    '',
    '',
  ]);
  expect(design).toContain('from $200,000 to $750,000');
  expect(design).toContain('for the final $250,000');
  expect([LAST_NIGHT.startsWith, LAST_NIGHT.goal].map(money)).toEqual(['$750,000', '$1,000,000']);
});

test('the report card’s chance of going broke uses the numbers that were measured', () => {
  const page = readFileSync('docs/research/simulation-results.md', 'utf8');
  const measured = page.split('<!-- count-facts -->')[1]!.split('<!-- end of count-facts -->')[0]!;
  const numberIn = (cell: string) => parseFloat(cell.replace('+', ''));
  ONE_IN_EACH_TOWN.forEach(([town, number], at) => {
    const facts = COUNT_FACTS[at]!;
    expect(facts.rules).toBe(LEVELS.find(({ level }) => level === number)!.rules);
    const [results, byCount] = measured
      .split(`**${town}**`)[1]!
      .split('**')[0]!
      .split('| Count |')
      .map((part) =>
        part
          .split('\n')
          .filter((line) => /^\| [+-]?\d/.test(line))
          .map((line) => line.split('|').slice(1, -1).map(numberIn)),
      );
    expect(facts.results).toEqual(results!.map(([bets, share]) => [2 * bets!, share]));
    expect(byCount).toHaveLength(COUNTS.length);
    expect(facts.edges).toEqual(byCount!.map(([, , edge]) => edge));
    expect(facts.next).toEqual(byCount!.map(([, , , ...next]) => next));
  });
});
