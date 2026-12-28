import { describe, expect, test } from 'vitest';
import { Game } from '../engine/testing/game.ts';
import { LAS_VEGAS } from '../engine/rules.ts';
import { seededRandom } from '../engine/shuffle.ts';
import { PACES, type Pace } from './pace.ts';
import { Playback } from './playback.ts';
import type { TableEvent } from '../engine/events.ts';

/** A whole round with a split, a double, a bust and a dealer who draws. */
function aRound(): TableEvent[] {
  return new Game(LAS_VEGAS, {
    hands: ['10 6', '8 8', 'A K'],
    dealer: '6 10',
    next: '9 3 10 2 9 5',
  }).play('hit', 'split', 'double', 'hit', 'stand').events;
}

/** Writes down what a playback tells the rest of the game, in order. */
function record(playback: Playback) {
  const heard: { started: TableEvent[]; shown: TableEvent[]; caughtUp: number } = {
    started: [],
    shown: [],
    caughtUp: 0,
  };
  playback.listen({
    started: (event) => heard.started.push(event),
    shown: (event) => heard.shown.push(event),
    caughtUp: () => (heard.caughtUp += 1),
  });
  return heard;
}

/** Advances in small steps, and says when each card was on the screen. */
function cardTimes(playback: Playback, seconds: number): number[] {
  const times: number[] = [];
  let now = 0;
  const stop = playback.listen({
    shown: (event) => 'card' in event && times.push(now),
  });
  for (; now < seconds * 1000; now += 5) playback.advance(5);
  stop();
  return times;
}

describe('playing events back', () => {
  test('every event is shown once and in order, however often the speed changes or is skipped', () => {
    const problems: string[] = [];
    for (let seed = 1; seed <= 300; seed++) {
      const random = seededRandom(seed);
      const below = (limit: number) => Math.floor(random() * limit);
      const events = aRound();
      const playback = new Playback(PACES[below(PACES.length)]!);
      const heard = record(playback);
      let given = 0;
      for (let step = 0; step < 400; step++) {
        const what = below(12);
        if (what === 0) playback.pace = PACES[below(PACES.length)]!;
        else if (what === 1) playback.tap();
        else if (what === 2 && below(4) === 0) {
          playback.skip();
          const all = Math.min(given, events.length);
          if (heard.shown.length !== all) problems.push(`seed ${seed}: skipping left some out`);
        } else if (what === 3) {
          const more = below(4);
          playback.add(events.slice(given, given + more));
          given += more;
        } else playback.advance(random() ** 3 * 2000);
        const soFar = heard.started.length - heard.shown.length;
        if (soFar < 0 || soFar > 1) problems.push(`seed ${seed}: shown before it started`);
      }
      playback.add(events.slice(given));
      playback.skip();
      for (const [name, list] of [
        ['started', heard.started],
        ['shown', heard.shown],
      ] as const) {
        const same =
          list.length === events.length && list.every((event, at) => event === events[at]);
        if (!same) problems.push(`seed ${seed}: ${name} ${list.length} of ${events.length}`);
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
  });

  test('at full speed the first cards land 0.6 seconds apart', () => {
    const playback = new Playback('full');
    playback.add(aRound());
    const times = cardTimes(playback, 12).slice(0, 7);
    const gaps = times.slice(1).map((time, at) => time - times[at]!);
    // Seven cards go to three players and the dealer. The eighth is face down.
    expect(gaps).toHaveLength(6);
    for (const gap of gaps) expect(Math.abs(gap - 600)).toBeLessThanOrEqual(5);
  });

  test('each pace is slower than the next', () => {
    const lengths = (['slow', 'medium', 'brisk', 'full'] as const).map((pace) => {
      const playback = new Playback(pace);
      playback.add(aRound());
      return cardTimes(playback, 80).at(-1)!;
    });
    expect(lengths).toEqual([...lengths].sort((a, b) => b - a));
    expect(new Set(lengths).size).toBe(4);
  });

  test('at the slowest pace nothing happens until a tap, and then one card comes', () => {
    const playback = new Playback('tap');
    const heard = record(playback);
    playback.add(aRound());
    const cards = () => heard.shown.filter((event) => 'card' in event).length;
    const seen: number[] = [];
    for (let tap = 0; tap < 4; tap++) {
      playback.advance(60_000);
      seen.push(cards());
      expect(playback.isWaitingForTap).toBe(true);
      playback.tap();
    }
    expect(seen).toEqual([0, 1, 2, 3]);
  });

  test('it says once each time it starts to wait for a tap, and never at another pace', () => {
    const waits = (pace: Pace) => {
      const playback = new Playback(pace);
      const heard = record(playback);
      const cardsThen: number[] = [];
      const cards = () => heard.shown.filter((event) => 'card' in event).length;
      playback.listen({ waiting: () => cardsThen.push(cards()) });
      playback.add(aRound());
      for (let tap = 0; tap < 4; tap++) {
        for (let frame = 0; frame < 500; frame++) playback.advance(16);
        playback.tap();
      }
      return cardsThen;
    };
    expect(waits('tap')).toEqual([0, 1, 2, 3]);
    expect(waits('slow')).toEqual([]);
  });

  test('leaving the slowest pace lets the cards come by themselves', () => {
    const playback = new Playback('tap');
    const heard = record(playback);
    playback.add(aRound());
    playback.advance(60_000);
    playback.pace = 'full';
    playback.advance(1000);
    expect(heard.shown.some((event) => 'card' in event)).toBe(true);
  });

  test('it says when everything has been shown, at the moment the last event lands', () => {
    const events = aRound();
    const playback = new Playback('full');
    const heard = record(playback);
    const shownWhenTold: number[] = [];
    playback.listen({ caughtUp: () => shownWhenTold.push(heard.shown.length) });
    playback.add(events);
    expect(playback.isCaughtUp).toBe(false);
    playback.advance(120_000);
    expect(playback.isCaughtUp).toBe(true);
    expect(shownWhenTold).toEqual([events.length]);
  });

  test('a new pace takes over halfway through a move, without starting it again', () => {
    const [card] = aRound().filter((event) => event.type === 'card-dealt');
    const playback = new Playback('slow');
    const heard = record(playback);
    playback.add([card!]);
    playback.advance(280);
    const before = playback.moving!.part;
    playback.pace = 'full' satisfies Pace;
    expect(playback.moving!.part).toBe(before);
    expect(before).toBeGreaterThan(0.4);
    // What's left of the move, at the new pace. Starting again would take 380.
    playback.advance(230);
    expect(heard).toMatchObject({ started: [card], shown: [card] });
  });
});
