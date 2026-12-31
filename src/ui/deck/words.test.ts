import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { RANKS } from '../../engine/card.ts';
import type { Standing } from '../../progress/best-time.ts';
import { deckToCount } from '../../progress/deck-clock.ts';
import { BestTime } from '../../progress/best-time.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { signed } from '../../table/words.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { DeckGame, type DeckView } from './deck-game.ts';
import {
  beforeText,
  goOnText,
  HOW_IT_GOES,
  lastCardText,
  PUT_AWAY,
  QUESTIONS,
  shortTime,
  standingText,
  TIME_NOT_KEPT,
  timeText,
  TO_AIM_FOR,
  waitsText,
} from './words.ts';

const end = (standing: Standing, tenths: number, before: number | null) =>
  ({
    standing,
    before,
    result: { tenths, right: standing !== 'not right', last: { rank: 'J', suit: '♣' } },
  }) as const satisfies DeckView['end'];
const told = (right: boolean, running: number) =>
  goOnText({ running, verdict: { grade: { right } } } as Pick<DeckView, 'verdict' | 'running'>);

const STANDINGS: Standing[] = ['first', 'best', 'same', 'slower', 'not right'];
const ALL = [
  HOW_IT_GOES,
  PUT_AWAY,
  TIME_NOT_KEPT,
  waitsText(true),
  waitsText(false),
  ...Object.values(QUESTIONS),
  ...beforeText(null),
  ...beforeText(1_234),
  told(true, 3),
  told(false, -2),
  ...STANDINGS.flatMap((standing) =>
    [150, 200, 201, 1_900].map((tenths) => standingText(end(standing, tenths, 413))),
  ),
  standingText(end('not right', 900, null)),
];

describe('what’s said around a deck against the clock', () => {
  test('has the times right, to a tenth of a second', () => {
    expect([4, 483, 599, 600, 725, 1_234].map(timeText)).toEqual([
      '0.4 seconds',
      '48.3 seconds',
      '59.9 seconds',
      '1 minute 0.0 seconds',
      '1 minute 12.5 seconds',
      '2 minutes 3.4 seconds',
    ]);
    expect([483, 600, 725, 6_605].map(shortTime)).toEqual([
      '48.3 s',
      '1:00.0',
      '1:12.5',
      '11:00.5',
    ]);
  });

  test('says beforehand how often the deck stops, and it stops that often', () => {
    const stops = new Set(
      Array.from({ length: 50 }, (_, seed) => deckToCount(seededRandom(seed + 1)).stops.length),
    );
    expect(stops.size).toBe(1);
    const often = ['never', 'once', 'twice', 'three times'][[...stops][0]!];
    expect(HOW_IT_GOES).toContain(
      `I’ll stop you ${often} on the way, and once before the last card.`,
    );
  });

  test('says what the clock does, and it does that', () => {
    let now = 0;
    const game = new DeckGame({ drawSeed: () => 3, now: () => now, best: new BestTime(null) });
    // "The clock starts with your first card." However long somebody looks at the pile before that.
    now += 5_000;
    expect(game.view.runs).toBe(false);
    // "It stands still whenever I ask." Half a minute at every question changes nothing.
    for (let asked = 0; asked < 3; asked++) {
      while (game.turn()) now += 100;
      expect(game.view).toMatchObject({ runs: false, turns: false });
      now += 30_000;
      game.answer(game.view.running);
    }
    expect(game.view.end!.result.tenths).toBe(48);
    expect(beforeText(null)[0]).toBe(
      'The clock starts with your first card. It stands still whenever I ask.',
    );
  });

  test('says what becomes of the deck while the phone is upright', () => {
    expect(waitsText(false)).toBe('The deck is waiting, and the clock stands still.');
    // That one is gone, so nothing may sound as if it were still there.
    expect(waitsText(true)).toBe(
      'The clock was running, so that deck was put away. A fresh one is waiting.',
    );
  });

  test('names a time to aim for that’s in the research, with the book it’s from', () => {
    const research = readFileSync('docs/research/counting-math.md', 'utf8');
    const row = research.split('\n').find((line) => line.includes('ModernBlackjackPage78.htm'))!;
    expect(row).toMatch(new RegExp(`^\\| Count down one deck \\| ${TO_AIM_FOR} seconds \\|`));
    expect(beforeText(null)).toContain('Players learn to do a deck in 20 seconds.');
    // Whoever gets there hears so, and nobody else hears that they didn't.
    const said = (tenths: number) => standingText(end('best', tenths, 413));
    expect(said(200)).toMatch(
      /It was 41\.3 seconds\. And that’s as fast as players learn to be\.$/,
    );
    expect(said(201)).toMatch(/It was 41\.3 seconds\.$/);
    expect(standingText(end('not right', 150, 413))).not.toMatch(/players/);
  });

  test('says what the last card was, and that the deck comes to zero with it', () => {
    for (const rank of RANKS) {
      const words = lastCardText({ last: { rank, suit: '♠' } });
      expect(words).toContain(`It counts ${signed(hiLoValue(rank))}, so the deck comes to zero.`);
    }
    expect(lastCardText({ last: { rank: '8', suit: '♠' } })).toMatch(/^The last one is an 8\./);
    expect(lastCardText({ last: { rank: 'K', suit: '♠' } })).toMatch(/^The last one is a king\./);
  });

  test('says where to go on from, whether the count was right or not', () => {
    expect([told(true, 3), told(false, -2)]).toEqual(['That’s it, +3. Go on.', 'Go on from −2.']);
    expect(goOnText({ running: 0, verdict: null })).toBe('');
  });

  test('says how a time compares, and only calls it a best one when it is', () => {
    expect(STANDINGS.map((standing) => standingText(end(standing, 900, 413)))).toEqual([
      'Every count was right. That’s your time to beat.',
      'Every count was right, and that’s your best. It was 41.3 seconds.',
      'Every count was right, and it’s as fast as your best.',
      'Every count was right. Your best is 41.3 seconds.',
      'A count was off, so this time isn’t kept. Your best is still 41.3 seconds.',
    ]);
    expect(standingText(end('not right', 900, null))).toBe(
      'A count was off, so this time isn’t kept. With all of them right, it is.',
    );
  });

  test('tells nobody off, and is never more than three short sentences', () => {
    for (const text of ALL) {
      expect(text).not.toMatch(/\b(?:slow\w*|wrong|only managed|too|should have|failed|sorry)\b/i);
      const sentences = text.split(/(?<=[.?]) /);
      expect(sentences.length, text).toBeLessThanOrEqual(3);
      for (const one of sentences) expect(one.split(' ').length, one).toBeLessThanOrEqual(16);
    }
  });
});
