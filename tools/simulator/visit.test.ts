import { describe, expect, test } from 'vitest';
import { STAGES } from '../../src/heat/heat.ts';
import type { TableEvent } from '../../src/engine/events.ts';
import { ENDLESS, PLAYER, SimulatedGame } from './game.ts';
import { findLevel } from '../../src/progress/levels.ts';
import { taughtBy } from './player.ts';
import { whenThrownOut } from './studies/heat.ts';
import {
  playVisit,
  playVisits,
  type Bets,
  type Levers,
  type VisitOptions,
  type Visits,
} from './visit.ts';

const SEED = 1964;

function options(level: number, bets: Bets, levers: Levers, visits = 800): VisitOptions {
  return {
    setting: findLevel(level),
    skill: taughtBy(level),
    bets,
    levers,
    heat: true,
    hands: 60,
    visits,
    seed: SEED,
  };
}

const played = new Map<string, Visits>();
/** Many visits, played once however often they're asked about. */
function many(level: number, bets: Bets, levers: Levers): Visits {
  const key = `${level} ${bets} ${levers}`;
  if (!played.has(key)) played.set(key, playVisits(options(level, bets, levers)));
  return played.get(key)!;
}

/** The share of these visits that got at least this far. */
function share(level: number, bets: Bets, levers: Levers, stage: (typeof STAGES)[number]) {
  const { reached, visits } = many(level, bets, levers);
  return reached[STAGES.indexOf(stage)]! / visits;
}

function thrownOut(level: number, bets: Bets, levers: Levers) {
  const all = many(level, bets, levers);
  return { share: all.thrownOut / all.visits, when: whenThrownOut([all]) };
}

/** What was written down before the first run, for two decks and for four. */
describe('what counts as good heat', () => {
  test('one step at a time never gets anybody thrown out, or even reported', () => {
    for (const level of [7, 8, 9]) {
      const { reached, jumps } = many(level, 'one step at a time', 'none');
      expect([level, ...reached.slice(3), jumps]).toEqual([level, 0, 0, 0]);
      expect(reached[1]).toBeGreaterThan(0);
    }
  });

  test('betting exactly as taught is watched, seldom ends at the door, and never does with levers', () => {
    for (const level of [7, 8, 9]) {
      expect(share(level, 'to the letter', 'none', 'glancing')).toBeGreaterThan(0.5);
      expect(share(level, 'to the letter', 'none', 'closer')).toBeGreaterThan(0.2);
      expect(thrownOut(level, 'to the letter', 'none').share).toBeLessThan(0.05);
      expect(thrownOut(level, 'to the letter', 'some').share).toBeLessThan(0.005);
      const { walked, thrownOut: out } = many(level, 'to the letter', 'walks');
      expect([level, out]).toEqual([level, 0]);
      if (level < 9) expect(walked).toBeGreaterThan(5);
    }
  });

  test('jumping from the smallest bet to eight times it, over and over, does', () => {
    for (const level of [7, 9]) {
      const none = thrownOut(level, 'smallest, then eight times', 'none');
      expect(none.share).toBeGreaterThan(0.95);
      expect(none.when!.middle).toBeLessThanOrEqual(20);
      expect(none.when!.soonest).toBeGreaterThanOrEqual(5);
      expect(thrownOut(level, 'smallest, then eight times', 'everything').share).toBeGreaterThan(
        0.75,
      );
    }
  });
});

describe('the ways around it that reviewers found', () => {
  test('end at the door when the bets or the tables are what gives them away', () => {
    const hopper = thrownOut(7, 'to the letter', 'leaves bad shoes').share;
    const ladder = thrownOut(7, 'nearly two steps at a time', 'none').share;
    expect(hopper).toBeGreaterThan(0.9);
    expect(ladder).toBeGreaterThan(0.4);
    // It isn't one long visit any more, so there are other tables in it.
    const { left, visits } = many(7, 'to the letter', 'leaves bad shoes');
    expect(left / visits).toBeGreaterThan(3);
  });

  test('stop at one hand in three or so when they only sit out', () => {
    for (const [bets, levers] of [
      ['only at good counts', 'none'],
      ['to the letter', 'skips bad hands'],
    ] as const) {
      const { satOut, hands } = many(7, bets, levers);
      expect(satOut / hands).toBeGreaterThan(0.2);
      expect(satOut / hands).toBeLessThan(0.3);
    }
  });
});

describe('a visit', () => {
  test('adds up, and is the same every time', () => {
    const some = { ...options(7, 'smallest, then eight times', 'none', 30) };
    const all = playVisits(some);
    expect(playVisits(some)).toEqual(all);
    const each = Array.from({ length: 30 }, (_, one) => playVisit(some, SEED + one));
    const sum = (what: 'won' | 'hands' | 'jumps' | 'earlyShuffles') =>
      each.reduce((total, visit) => total + visit[what], 0);
    expect(all).toMatchObject({
      visits: 30,
      won: sum('won'),
      hands: sum('hands'),
      jumps: sum('jumps'),
      earlyShuffles: sum('earlyShuffles'),
    });
    expect(all.reached[0]).toBe(30);
    expect(Object.values(all.thrownOutAfter).reduce((one, other) => one + other, 0)).toBe(
      all.thrownOut,
    );
    // Somebody who's thrown out plays no more hands.
    expect(each[0]!.hands).toBe(each[0]!.thrownOut);
  });

  test('without anybody watching is an ordinary one', () => {
    const quiet = { ...options(8, 'to the letter', 'some'), heat: false };
    for (let seed = 0; seed < 20; seed++) {
      const { won, hands, earlyShuffles, satOut, furthest } = playVisit(quiet, seed);
      const game = new SimulatedGame(quiet.setting, quiet.skill, ENDLESS, seed);
      for (let hand = 0; hand < 60; hand++) game.playRound();
      expect(won).toBeCloseTo((game.seat.cash - ENDLESS) / quiet.setting.smallestBet, 6);
      expect([hands, earlyShuffles, satOut, furthest]).toEqual([60, 0, 0, 0]);
    }
  });

  test('has every tip paid for', () => {
    const paid = (levers: Levers) => playVisits(options(7, 'always the smallest', levers, 200));
    const [none, all] = [paid('none'), paid('everything')];
    expect([none.tips, all.tips]).toEqual([0, 200 * 6]);
    // Six bets each, on top of what the drinks and the cards come to.
    expect((none.won - all.won) / 200).toBeGreaterThan(5);
    expect((none.won - all.won) / 200).toBeLessThan(7);
  });
});

test('a round that is sat out is dealt to the others, counted, and costs nothing', () => {
  const game = new SimulatedGame(findLevel(7), taughtBy(7), ENDLESS, SEED);
  const events: TableEvent[] = [];
  game.events = events;
  let bets = 0;
  for (let round = 0; round < 4; round++) game.playRound({ bet: () => (bets += 1) }, 0);
  expect([game.seat.cash, bets]).toEqual([ENDLESS, 0]);
  const cards = events.filter(({ type }) => type === 'card-dealt');
  expect(cards.length).toBeGreaterThan(4 * 3 * 2 - 1);
  expect(cards.some((event) => 'seat' in event && event.seat === PLAYER)).toBe(false);
  // Every card but the burned one has been seen, and so counted.
  const worth = events.flatMap((event) => ('card' in event ? [event.card.rank] : []));
  const by = (ranks: string) => worth.filter((rank) => ranks.split(' ').includes(rank)).length;
  expect(game.running).toBe(by('2 3 4 5 6') - by('10 J Q K A'));
});

test('a player can bet something else than the bet table says, for one round', () => {
  const game = new SimulatedGame(findLevel(7), taughtBy(7), ENDLESS, SEED);
  game.getReady();
  const smallest = findLevel(7).smallestBet;
  expect([game.wantsToBet, game.playRound(undefined, 6 * smallest)]).toEqual([
    smallest,
    6 * smallest,
  ]);
});

test('the middle hand is the one by which half of them are gone', () => {
  const pieces = (after: Record<number, number>[]) =>
    after.map(
      (thrownOutAfter) => ({ thrownOutAfter }) as Parameters<typeof whenThrownOut>[0][number],
    );
  expect(whenThrownOut(pieces([{ 9: 1, 20: 1 }, { 12: 1 }]))).toEqual({ middle: 12, soonest: 9 });
  expect(whenThrownOut(pieces([{ 30: 5 }, { 7: 1 }]))).toEqual({ middle: 30, soonest: 7 });
  expect(whenThrownOut(pieces([{}]))).toBeNull();
});
