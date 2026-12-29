import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { COUNT_FACTS } from './count-facts.ts';
import { chanceOfGoingBroke } from './going-broke.ts';
import { findLevel, LAST_NIGHT, MONEY_LEVELS } from './levels.ts';

/** The chance at a level with its minimum cash, in percent, for these bets at these counts. */
function chance(number: number, bets: [count: number, bet: number][], cash?: number): number {
  const level = findLevel(number);
  const staked = bets.map(([count, bet]) => ({ count, bet }));
  const has = cash === undefined ? level.minimumCash : dollars(cash);
  return 100 * chanceOfGoingBroke(level, staked, has);
}

/** How often it happened to the simulator's players, from docs/research/simulation-results.md. */
const PLAYED_OUT: [level: number, bets: [number, number][], percent: number][] = [
  [3, [[0, 4]], 16.5],
  [3, [[0, 8]], 49.4],
  [3, [[0, 16]], 73.8],
  [4, [[0, 8]], 8.1],
  [6, [[0, 8]], 25.6],
  [6, [[0, 16]], 57.7],
  [
    6,
    [
      [1, 1],
      [2, 20],
    ],
    27.9,
  ],
  [
    6,
    [
      [1, 1],
      [2, 60],
    ],
    69.7,
  ],
  [
    6,
    [
      [1, 1],
      [2, 2],
      [3, 4],
      [4, 8],
    ],
    0.2,
  ],
  [
    7,
    [
      [1, 1],
      [2, 60],
    ],
    35.8,
  ],
  [
    9,
    [
      [1, 1],
      [2, 60],
    ],
    6.7,
  ],
];

describe('the chance of going broke', () => {
  test('is within two points of what happens when it’s all played out', () => {
    const off = PLAYED_OUT.map(([level, bets, percent]) => chance(level, bets) - percent);
    expect(Math.max(...off.map(Math.abs))).toBeLessThan(2);
  });

  test('is next to nothing at any level for somebody who bets as they’re taught', () => {
    const asTaught = MONEY_LEVELS.map(({ level }) => {
      if (level < 5) return chance(level, [[0, 1]]);
      const running: [number, number][] = [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 4],
      ];
      const byTrueCount: [number, number][] = [
        [1, 1],
        [2, 2],
        [3, 4],
        [4, 8],
      ];
      return chance(level, level === 5 ? running : byTrueCount);
    });
    expect(Math.max(...asTaught)).toBeLessThan(0.4);
    expect(Math.min(...asTaught)).toBeGreaterThanOrEqual(0);
  });

  test('goes up with bigger bets, and down with more money', () => {
    const bets = [2, 4, 8, 16].map((bet) => chance(3, [[0, bet]]));
    expect(bets).toEqual(bets.toSorted((one, other) => one - other));
    const money = [100, 200, 400, 800].map((cash) => chance(3, [[0, 8]], cash));
    expect(money).toEqual(money.toSorted((one, other) => other - one));
    expect(money[0]! - money[3]!).toBeGreaterThan(50);
  });

  test('is certain for somebody who can’t make the smallest bet, and nothing before any bet', () => {
    expect(chance(6, [[0, 1]], 24)).toBe(100);
    // The last bet they have is lost about half the time, and they play on when it isn't.
    expect(chance(6, [[0, 1]], 25)).toBeGreaterThan(50);
    expect(chance(6, [[0, 1]], 25)).toBeLessThan(100);
    expect(chance(6, [])).toBe(0);
    // Everything they have, on every hand.
    expect(chance(3, [[0, 1_000]])).toBeGreaterThan(99);
  });

  test('goes by how often each count comes, and not by how often it came this time', () => {
    // The same bets at the same counts, once on a night of good counts and once on a poor one.
    const good = chance(6, [[0, 1], ...Array<[number, number]>(30).fill([4, 20])]);
    const poor = chance(6, [...Array<[number, number]>(30).fill([0, 1]), [4, 20]]);
    expect(good).toBeCloseTo(poor, 8);
    // Two different bets at one count each come as often as they did.
    const half = chance(3, [
      [0, 1],
      [0, 8],
    ]);
    expect(half).toBeGreaterThan(
      chance(3, [
        [0, 1],
        [0, 1],
        [0, 1],
        [0, 8],
      ]),
    );
    expect(half).toBeLessThan(chance(3, [[0, 8]]));
  });

  test('takes the nearest count for one that never came', () => {
    // Nothing between 1 and 5: then 2 and 3 go by the bet at 1, and 4 by the one at 5.
    const gaps = chance(6, [
      [1, 1],
      [5, 20],
    ]);
    const filled = chance(6, [
      [0, 1],
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 20],
      [5, 20],
      [6, 20],
    ]);
    expect(gaps).toBeCloseTo(filled, 8);
    // The furthest counts are put together with everything beyond them.
    expect(
      chance(6, [
        [-9, 1],
        [15, 20],
      ]),
    ).toBeCloseTo(
      chance(6, [
        [0, 1],
        [6, 20],
      ]),
      8,
    );
  });

  test('is there for every town, and says so when it’s missing for one', () => {
    for (const { rules } of COUNT_FACTS) {
      expect(MONEY_LEVELS.some((level) => level.rules === rules)).toBe(true);
    }
    const level = findLevel(9);
    expect(LAST_NIGHT.rules).toBe(level.rules);
    const elsewhere = { ...level, rules: { ...level.rules } };
    expect(() => chanceOfGoingBroke(elsewhere, [{ count: 0, bet: 1 }], 100)).toThrow('these rules');
  });
});
