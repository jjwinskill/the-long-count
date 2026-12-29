import { describe, expect, test } from 'vitest';
import { dollars } from '../../src/engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS } from '../../src/engine/rules.ts';
import { ENDLESS, PLAYER, SimulatedGame } from './game.ts';
import { findLevel, LAST_NIGHT, MONEY_LEVELS, nextMinimum } from '../../src/progress/levels.ts';
import { cashAfterMontage, topGrades } from '../../src/progress/montage.ts';
import { always, PERFECT, taughtBy } from './player.ts';
import { sum } from './statistics.ts';
import { playClimbs, playRounds, playTries } from './tasks.ts';
import type { TableEvent } from '../../src/engine/events.ts';

const SEED = 1964;

describe('many rounds', () => {
  const setting = { rules: LAS_VEGAS, smallestBet: dollars(25), others: 2 };
  const options = { setting, skill: PERFECT, rounds: 4_000, seed: SEED };

  test('add up to what the table says it paid', () => {
    const { rounds, bet, won, squared, shuffles } = playRounds(options);
    const game = new SimulatedGame(setting, PERFECT, ENDLESS, SEED);
    const events: TableEvent[] = [];
    game.events = events;
    for (let round = 0; round < 4_000; round++) game.playRound();
    // Every payment to the player, round by round, in smallest bets.
    const results: number[] = [];
    let bets = 0;
    let shuffled = 0;
    for (const event of events) {
      if (event.type === 'round-started') results.push(0);
      if (event.type === 'shuffled') shuffled += 1;
      if (!('seat' in event) || event.seat !== PLAYER) continue;
      if (event.type === 'bet-placed') bets += event.bet / setting.smallestBet;
      if (event.type === 'settled' || event.type === 'insurance-settled') {
        results[results.length - 1]! += event.net / setting.smallestBet;
      }
    }
    expect([rounds, bet, won, shuffles]).toEqual([4_000, bets, sum(results), shuffled]);
    expect(squared).toBeCloseTo(sum(results.map((result) => result * result)), 6);
  });

  test('are sorted by the count they were bet at', () => {
    // The four steps bet more at higher counts, so the average bet shows whether they're sorted.
    const { byCount, ...all } = playRounds({ ...options, byCount: 'true' });
    const averages = (sorted: typeof byCount, counts: number[]) =>
      counts.map((count) => sorted[count] && sorted[count].bet / sorted[count].rounds);
    expect(averages(byCount, [-2, 0, 1, 2, 3, 4, 8])).toEqual([1, 1, 1, 2, 4, 8, 8]);
    const groups = Object.values(byCount);
    expect(sum(groups.map(({ rounds }) => rounds))).toBe(all.rounds);
    expect(sum(groups.map(({ won }) => won))).toBeCloseTo(all.won, 6);

    const level = { ...options, setting: findLevel(5), skill: taughtBy(5) };
    const running = playRounds({ ...level, byCount: 'running' }).byCount;
    expect(averages(running, [-1, 0, 1, 2, 3, 6])).toEqual([1, 1, 2, 3, 4, 4]);
  });
});

describe('many tries', () => {
  const setting = { rules: HOT_SPRINGS, smallestBet: dollars(5), others: 0 };
  const from = { setting, skill: PERFECT, cash: dollars(50), tries: 400, seed: SEED };

  test('stop at the money, at the last chip, or when time is up', () => {
    const goal = dollars(100);
    const { cash, rounds } = playTries({ ...from, goal, mostRounds: 20 });
    const how = cash.map((end, one) => {
      if (end >= goal) return 'made it';
      if (end < setting.smallestBet) return 'broke';
      return rounds[one] === 20 ? 'time is up' : 'stopped for no reason';
    });
    const times = (what: string) => how.filter((one) => one === what).length;
    expect(times('stopped for no reason')).toBe(0);
    expect(Math.min(times('made it'), times('broke'), times('time is up'))).toBeGreaterThan(20);
    expect(Math.max(...rounds)).toBe(20);
  });

  test('stop as soon as they can, not a round later', () => {
    const goal = dollars(100);
    const { cash, rounds } = playTries({ ...from, tries: 100, goal, mostRounds: 60 });
    const again = rounds.map((stopped, one) => {
      const game = new SimulatedGame(setting, PERFECT, from.cash, SEED + one);
      for (let round = 1; round < stopped; round++) game.playRound();
      const before = game.seat.cash;
      game.playRound();
      return { ranOn: before >= goal || before < setting.smallestBet, cash: game.seat.cash };
    });
    expect(again.filter(({ ranOn }) => ranOn)).toEqual([]);
    expect(again.map((one) => one.cash)).toEqual(cash);
  });
});

describe('a graded try', () => {
  test('plays the same game, and passes on its grades alone', () => {
    const night = {
      setting: LAST_NIGHT,
      cash: LAST_NIGHT.startsWith,
      goal: LAST_NIGHT.goal,
      mostRounds: 10_000,
      tries: 100,
      seed: SEED,
    };
    const graded = playTries({ ...night, skill: PERFECT, gradedAs: LAST_NIGHT.level });
    expect(graded).toEqual({
      ...playTries({ ...night, skill: PERFECT }),
      passed: Array(100).fill(true),
    });
    // Someone who bets big at every count often gets the money, and doesn't pass.
    const reckless = playTries({
      ...night,
      skill: { ...PERFECT, bets: always(8) },
      gradedAs: LAST_NIGHT.level,
    });
    expect(reckless.cash.filter((cash) => cash >= night.goal).length).toBeGreaterThan(50);
    expect(reckless.passed.filter(Boolean).length).toBeLessThan(5);
  });
});

describe('a climb', () => {
  test('carries the money from each table, through its montage, to the next table', () => {
    const [climb] = playClimbs({ grades: 'top grades', tries: 1, seed: SEED });
    const level3 = findLevel(3);
    const first = new SimulatedGame(level3, taughtBy(3), level3.minimumCash, SEED);
    for (let round = 0; round < level3.length.hands; round++) first.playRound();
    const second = cashAfterMontage(level3, topGrades(level3), first.seat.cash);
    expect(climb!.arrivesWith[0]).toBe(second);

    const level4 = findLevel(4);
    const next = new SimulatedGame(level4, taughtBy(4), second, SEED + 100_000);
    for (let round = 0; round < level4.length.hands; round++) next.playRound();
    expect(climb!.arrivesWith[1]).toBe(cashAfterMontage(level4, topGrades(level4), next.seat.cash));
    expect(climb!.arrivesWith).toHaveLength(MONEY_LEVELS.length);
  });

  test('says where the player went broke, and still goes on from there', () => {
    const climbs = playClimbs({ grades: 'bare pass', tries: 500, seed: SEED });
    const broke = climbs.flatMap((climb, one) => (climb.wentBroke.length > 0 ? [one] : []));
    expect(broke.length).toBeGreaterThan(0);
    for (const one of broke) {
      const { arrivesWith, wentBroke } = climbs[one]!;
      const again = MONEY_LEVELS.filter((level, index) => {
        const cash = index === 0 ? level.minimumCash : arrivesWith[index - 1]!;
        const seed = SEED + one + index * 100_000;
        const game = new SimulatedGame(level, taughtBy(level.level), cash, seed);
        for (let round = 0; round < level.length.hands && !game.broke; round++) game.playRound();
        // With nothing left, the montage has to be what gets them to the next level.
        if (game.broke) expect(arrivesWith[index]).toBe(nextMinimum(level));
        return game.broke;
      });
      expect(wentBroke).toEqual(again.map(({ level }) => level));
      expect(arrivesWith).toHaveLength(MONEY_LEVELS.length);
    }
  });
});
