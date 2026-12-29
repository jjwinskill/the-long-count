import { describe, expect, test } from 'vitest';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import { Game } from '../engine/testing/game.ts';
import { adviseOnInsurance, adviseOnPlay, countForPlays, type PlaysBy } from './advice.ts';
import { findLevel } from './levels.ts';

const STRICT = findLevel(8).judging;

/** The first hand of a fresh shoe, which has too many cards left for any reading but the full one. */
function facing(rules: Rules, hand: string, dealer: string) {
  return new Game(rules, { hands: [hand], dealer: `${dealer} 7` }).table;
}

const advise = (
  playsBy: PlaysBy,
  running: number,
  hand: string,
  dealer: string,
  rules = LAS_VEGAS,
) => adviseOnPlay(facing(rules, hand, dealer), running, playsBy, STRICT);

describe('advice on a play', () => {
  test('is the chart alone before the count matters, whatever the count is', () => {
    const plays: [hand: string, dealer: string][] = [
      ['10 6', '10'],
      ['10 7', '10'],
      ['6 5', '6'],
      ['8 8', '10'],
    ];
    for (const running of [-40, 0, 40]) {
      expect(plays.map((hand) => advise('chart', running, ...hand)?.best)).toEqual([
        'hit',
        'stand',
        'double',
        'split',
      ]);
    }
    expect(advise('chart', 40, '10 6', '10')!.countPlay).toBeNull();
  });

  test('is only for the count-based plays when that is what is being taught', () => {
    const only = (running: number, hand: string, dealer: string) =>
      advise('count-based plays', running, hand, dealer);
    expect(only(20, '10 7', '10')).toBeNull();
    expect(only(20, '8 8', '10')).toBeNull();
    // Whichever way it goes: the hand depends on the count even when the count is low.
    expect(only(20, '10 6', '10')).toMatchObject({
      best: 'stand',
      countPlay: { total: 16, against: 10, from: 0 },
    });
    expect(only(-20, '10 6', '10')).toMatchObject({ best: 'hit', countPlay: { total: 16 } });
  });

  test('goes by the chart and the count together, for every hand, once both are known', () => {
    const all = (running: number, hand: string, dealer: string) =>
      advise('chart and count', running, hand, dealer);
    expect(all(20, '10 7', '10')).toEqual({ best: 'stand', alsoRight: [], countPlay: null });
    // Four decks and a running count of 12 make a true count of 3: enough for 12 against a 2.
    expect(all(12, '10 2', '2')!.best).toBe('stand');
    expect(all(11, '10 2', '2')!.best).toBe('hit');
  });

  test('names the other play too, when that is just as right', () => {
    // In Reno the published chart for two decks splits these, and the one that's taught hits.
    const sixes = advise('chart', 0, '6 6', '2', RENO)!;
    expect([sixes.best, ...sixes.alsoRight].toSorted()).toEqual(['hit', 'split']);
    expect(advise('chart', 0, '10 6', '10', RENO)!.alsoRight).toEqual([]);
  });
});

describe('advice on insurance', () => {
  test('is never to take it, until the count is high enough and has been taught', () => {
    const insure = (playsBy: PlaysBy, running: number) => {
      const { table } = new Game(LAS_VEGAS, { hands: ['10 9'], dealer: 'A 7' });
      return adviseOnInsurance(table, running, playsBy, STRICT).best;
    };
    expect([11, 12].map((running) => insure('chart', running))).toEqual([false, false]);
    for (const playsBy of ['count-based plays', 'chart and count'] as const) {
      expect([11, 12].map((running) => insure(playsBy, running))).toEqual([false, true]);
    }
  });

  test('says so when either answer is right', () => {
    // 65 cards could be a deck or a deck and a half: 3 or more by the one, and less by the other.
    const { table } = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: 'A 7' });
    const shoe = [...table.shoe, ...table.shoe].slice(0, 65);
    const between = { ...table, rules: RENO, shoe, next: 0, discards: 39 };
    const either = (running: number) =>
      adviseOnInsurance(between, running, 'chart and count', STRICT).eitherIsRight;
    expect([3, 20].map(either)).toEqual([true, false]);
  });
});

test('plays are judged by the count only once it has been taught', () => {
  expect(countForPlays('chart', 5, STRICT)).toBeNull();
  expect(countForPlays('count-based plays', 5, STRICT)).toEqual({ running: 5, marks: 'half' });
  expect(countForPlays('chart and count', -2, findLevel(7).judging)).toEqual({
    running: -2,
    marks: 'whole',
  });
});
