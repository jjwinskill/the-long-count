import { describe, expect, test } from 'vitest';
import type { How } from '../audio/sound.ts';
import type { SoundName } from '../audio/recordings.ts';
import { RANKS, SUITS, type Card } from '../engine/card.ts';
import type { TableEvent } from '../engine/events.ts';
import { HOT_SPRINGS, LAS_VEGAS } from '../engine/rules.ts';
import { Game } from '../engine/testing/game.ts';
import { DESKTOP, PHONE } from '../table/layout.ts';
import { PACES, type Pace } from '../table/pace.ts';
import { Playback } from '../table/playback.ts';
import { landing, playTable, setOff } from './table-sounds.ts';

interface Heard {
  sound: SoundName;
  at: number;
  how: How | undefined;
  /** When it was cut short, if it was. */
  cut?: number;
}

/** A table that's played back with its sounds, on a clock that the test moves. */
function listenTo(events: readonly TableEvent[], pace: Pace = 'full') {
  const playback = new Playback(pace);
  const heard: Heard[] = [];
  let now = 0;
  playTable(playback, {
    play: (sound, how) => {
      const one: Heard = { sound, at: now, how };
      heard.push(one);
      return () => (one.cut = now);
    },
  });
  const landed: [type: TableEvent['type'], at: number][] = [];
  playback.listen({ shown: ({ type }) => landed.push([type, now]) });
  playback.add(events);
  return {
    playback,
    heard,
    landed,
    /** Lets time pass, a moment at a time. */
    async pass(milliseconds: number) {
      for (const until = now + milliseconds; now < until; now += 10) {
        playback.advance(10);
        await Promise.resolve();
      }
    },
  };
}

/** A whole round, with a split, a double, a bust and a dealer who draws. */
const aRound = () =>
  new Game(HOT_SPRINGS, {
    hands: ['10 6', '8 8', 'A K'],
    dealer: '6 10',
    next: '9 3 10 2 9 5',
  }).play('hit', 'split', 'double', 'hit', 'stand').events;

describe('the table’s sounds', () => {
  test('a card slides when it leaves the shoe, and snaps when it lands', async () => {
    const { events } = new Game(LAS_VEGAS, { hands: ['10 9'], dealer: '6 10' });
    const dealt = events.filter(({ type }) => /dealt/.test(type));
    for (const pace of PACES.filter((one) => one !== 'tap')) {
      const table = listenTo(dealt, pace);
      await table.pass(8_000);
      expect(table.heard.map(({ sound }) => sound)).toEqual(
        dealt.flatMap(() => ['card slides', 'card lands']),
      );
      const snaps = table.heard.filter(({ sound }) => sound === 'card lands');
      expect(snaps.map(({ at }) => at)).toEqual(table.landed.map(([, at]) => at));
    }
  });

  test('skipping ahead makes one sound, and not one for every card', async () => {
    const table = listenTo(aRound());
    await table.pass(3_000);
    const before = table.heard.length;
    expect(before).toBeGreaterThan(0);
    table.playback.skip();
    await Promise.resolve();
    expect(table.landed.length).toBeGreaterThan(20);
    expect(table.heard.length - before).toBe(1);
    await table.pass(3_000);
    expect(table.heard.length - before).toBe(1);
  });

  test('a card that’s made to land early stops sliding', async () => {
    const table = listenTo([
      { type: 'card-dealt', seat: 2, hand: 0, card: { rank: '7', suit: '♥' } },
    ]);
    await table.pass(100);
    table.playback.tap();
    await Promise.resolve();
    const [slide, snap] = table.heard;
    expect(slide).toMatchObject({ sound: 'card slides', cut: 100 });
    expect(snap).toMatchObject({ sound: 'card lands', at: 100 });
  });

  test('a shuffle has two riffles, and they go by the picture', async () => {
    const shuffled: TableEvent = { type: 'shuffled', cards: 104, cutAfter: 60, faceUp: [] };
    /** How far the picture was at each riffle, when this happens halfway to the first one. */
    const riffles = async (pace: Pace, during: (playback: Playback) => void = () => {}) => {
      const table = listenTo([shuffled], pace);
      const at: number[] = [];
      let done = false;
      for (let turn = 0; turn < 1_500; turn++) {
        const before = table.heard.length;
        await table.pass(10);
        const part = table.playback.moving?.part ?? 1;
        if (part > 0.14 && part < 1 && !done) {
          during(table.playback);
          done = true;
        }
        if (table.heard.length > before) at.push(part);
      }
      expect(table.heard.map(({ sound }) => sound)).toEqual(['riffle', 'riffle', 'deck down']);
      return at.slice(0, 2);
    };
    const all = [
      ...(await Promise.all(PACES.map((pace) => riffles(pace)))),
      await riffles('slow', (playback) => (playback.pace = 'full')),
      await riffles('full', (playback) => (playback.pace = 'slow')),
    ];
    for (const [first, second] of all) {
      expect(first).toBeCloseTo(0.28, 1);
      expect(second).toBeCloseTo(0.6, 1);
    }
  });

  test('everything that moves is heard, and each thing in its own way', () => {
    const card: Card = { rank: '7', suit: '♥' };
    const sounds = (event: TableEvent) => [setOff(event), landing(event)];
    const slides = [{ sound: 'card slides' }];
    const lands = [{ sound: 'card lands' }];
    expect(sounds({ type: 'dealer-turned-over', card })).toEqual([
      [{ sound: 'card turns' }],
      lands,
    ]);
    expect(sounds({ type: 'dealer-dealt', card })).toEqual([slides, lands]);
    // Put aside, and nobody looks at it.
    expect(sounds({ type: 'burned' })).toEqual([slides, [{ sound: 'card lands', volume: 0.5 }]]);
    expect(sounds({ type: 'cut-card-out' })).toEqual([slides, []]);
    expect(sounds({ type: 'round-over', discards: 9 })).toEqual([
      [{ sound: 'cards gathered' }],
      [],
    ]);
    // The riffles are heard on the way. In the middle of a round there are none.
    const shuffled = { type: 'shuffled', cards: 104, cutAfter: 60 } as const;
    const down = [{ sound: 'deck down' }];
    expect(sounds({ ...shuffled, faceUp: [] })).toEqual([[], down]);
    expect(sounds({ ...shuffled, faceUp: [card] })).toEqual([slides, down]);
    const insurance = { type: 'insurance-settled', seat: 2, cash: 0, net: 2_500 } as const;
    expect(sounds(insurance)).toEqual([[], [{ sound: 'chips spill' }]]);
  });

  test('chips are heard when they land, and not when none move', () => {
    const bet = { seat: 2, cash: 0 };
    const sounds = (event: TableEvent) => [
      ...setOff(event).map(({ sound }) => sound),
      '|',
      ...landing(event).map(({ sound }) => sound),
    ];
    expect(sounds({ type: 'bet-placed', bet: 2500, ...bet })).toEqual(['|', 'chip lands']);
    const play = { type: 'played', hand: 0, bet: 2500, ...bet } as const;
    expect(sounds({ ...play, play: 'double' })).toEqual(['|', 'chip lands']);
    expect(sounds({ ...play, play: 'split' })).toEqual(['|', 'chip lands']);
    expect(sounds({ ...play, play: 'hit' })).toEqual(['|']);
    expect(sounds({ ...play, play: 'stand' })).toEqual(['|']);
    const answer = { type: 'insurance-answered', ...bet } as const;
    expect(sounds({ ...answer, insurance: 1250 })).toEqual(['|', 'chip lands']);
    expect(sounds({ ...answer, insurance: 0 })).toEqual(['|']);
    const settled = { type: 'settled', hand: 0, ...bet } as const;
    expect(sounds({ ...settled, result: 'push', net: 0 })).toEqual(['|']);
    expect(sounds({ ...settled, result: 'win', net: 2500 })).toEqual(['|', 'chips spill']);
  });

  test('nothing that’s done about a pit boss can be heard, and neither can new chips', () => {
    // After a count check, a chip says that the answer was right. So nothing else there may sound so.
    for (const seat of [1, 2]) {
      for (const change of [-2_500, -1_000_000, 200_000]) {
        const event: TableEvent = { type: 'cash-changed', seat, change, cash: 50_000 };
        expect([setOff(event), landing(event)]).toEqual([[], []]);
      }
    }
    // Walking away, and an early shuffle that he has asked for.
    const others: TableEvent[] = [
      { type: 'seat-emptied', seat: 2, cash: 50_000 },
      { type: 'shuffle-called' },
    ];
    for (const event of others) expect([setOff(event), landing(event)]).toEqual([[], []]);
  });

  test('each seat is heard from the side it’s on, and further away than the player’s own', () => {
    const chip = (seat: number) =>
      landing({ type: 'bet-placed', seat, bet: 2_500, cash: 0 })[0] as How;
    for (const { width, seats } of [PHONE, DESKTOP]) {
      const sides = seats.map(({ space }) => Math.sign(Math.round(space.x - width / 2)));
      expect(sides).toEqual([1, 1, 0, -1, -1]);
      expect(seats.map((_, seat) => Math.sign(chip(seat).pan ?? 0))).toEqual(sides);
    }
    // The ones at the ends are further to the side, but never all the way.
    expect(Math.abs(chip(0).pan!)).toBeLessThan(0.6);
    expect(chip(0).pan!).toBeGreaterThan(chip(1).pan!);
    expect(chip(4).pan!).toBeLessThan(chip(3).pan!);
    for (const seat of [0, 1, 3, 4]) expect(chip(seat).volume).toBeLessThan(chip(2).volume ?? 1);
  });
});

describe('sound gives nothing away', () => {
  test('it’s the same for every card, whoever gets it', () => {
    const cards: Card[] = SUITS.flatMap((suit) => RANKS.map((rank) => ({ rank, suit })));
    const events = aRound().filter((event) => 'card' in event);
    expect(events.length).toBeGreaterThan(8);
    for (const event of events) {
      const kinds = cards.map((card) => {
        const other = { ...event, card };
        return JSON.stringify([setOff(other), landing(other)]);
      });
      expect(new Set(kinds).size, event.type).toBe(1);
    }
  });

  test('a card that’s face down sounds like any other', () => {
    const down: TableEvent = { type: 'dealer-dealt-face-down' };
    const up: TableEvent = { type: 'dealer-dealt', card: { rank: 'A', suit: '♠' } };
    expect([setOff(down), landing(down)]).toEqual([setOff(up), landing(up)]);
  });

  test('looking for blackjack is silent, and winning sounds like losing', () => {
    expect([...setOff({ type: 'dealer-checked' }), ...landing({ type: 'dealer-checked' })]).toEqual(
      [],
    );
    const settled = { type: 'settled', seat: 2, hand: 0, cash: 0 } as const;
    const kinds = [
      landing({ ...settled, result: 'blackjack', net: 3750 }),
      landing({ ...settled, result: 'win', net: 2500 }),
      landing({ ...settled, result: 'lose', net: -2500 }),
      landing({ ...settled, result: 'bust', net: -2500 }),
    ];
    expect(new Set(kinds.map((kind) => JSON.stringify(kind))).size).toBe(1);
  });
});
