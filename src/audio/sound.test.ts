import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RECORDINGS, SOUNDS } from './recordings.ts';
import {
  BEFORE_A_TUNE,
  BETWEEN_TUNES,
  HIDDEN,
  PATIENCE,
  SAMPLE,
  SOON,
  type Sound,
} from './sound.ts';
import { FakeAudio, settled } from './testing/fake-audio.ts';

let audio: FakeAudio;
let sound: Sound;
beforeEach(() => {
  vi.useFakeTimers();
  audio = new FakeAudio();
  sound = audio.sound();
});
afterEach(() => {
  vi.useRealTimers();
});

/** The first screen is up, the player has tapped, and the small sounds are here. */
async function begin(): Promise<void> {
  sound.load();
  sound.wake();
  await settled();
}

/** Lets time pass for the timers and for the sound. */
async function pass(milliseconds: number): Promise<void> {
  audio.now += milliseconds / 1000;
  await vi.advanceTimersByTimeAsync(milliseconds);
  await settled();
}

describe('before and after the first tap', () => {
  test('nothing is opened and nothing plays until the player taps something', async () => {
    sound.load();
    sound.goTo('reno');
    sound.play('card lands');
    await pass(60_000);
    expect(audio.opened).toBe(0);
    expect(audio.files).toEqual([]);

    sound.wake();
    await settled();
    expect(audio.opened).toBe(1);
    // What was asked for before is left out. The room is where we are now.
    expect(audio.files).toEqual(['room-reno']);
    sound.wake();
    await settled();
    expect(audio.opened).toBe(1);
  });

  test('nothing is fetched before the first screen is up, and then the small sounds come first', async () => {
    sound.wake();
    sound.goTo('reno');
    await settled();
    expect(audio.fetched).toEqual([]);
    audio.slow.add('riffle-1');
    sound.load();
    await settled();
    const small = RECORDINGS.filter((one) => 'plays' in one).map(({ file }) => file);
    // The room waits for the very last of them.
    expect(audio.fetched).toEqual(small);
    audio.arrive('riffle-1');
    await settled();
    expect(audio.fetched).toEqual([...small, 'room-reno']);
    // The music is the biggest, and the last.
    await pass(BEFORE_A_TUNE);
    expect(audio.fetched.at(-1)).toBe('music-reno');
  });

  test('somebody who has muted the game downloads none of it, until they want to hear it', async () => {
    sound.set({ muted: true });
    await begin();
    sound.goTo('reno');
    await pass(60_000);
    expect(audio.fetched).toEqual([]);
    expect(audio.opened).toBe(0);
    sound.set({ muted: false });
    await settled();
    expect(audio.files).toEqual(['room-reno']);
  });
});

test('a browser with no audio at all is silent, and isn’t asked again', async () => {
  audio.none = true;
  await begin();
  sound.goTo('reno');
  sound.wake();
  sound.sample('table');
  sound.play('card lands');
  await pass(BEFORE_A_TUNE);
  expect(await sound.listenTo(RECORDINGS[0]!)).toBeNull();
  expect(audio.opened).toBe(1);
  expect(audio.files).toEqual([]);
});

describe('a sound at the table', () => {
  test('is never the same recording twice in a row, or quite the same speed', async () => {
    await begin();
    for (let turn = 0; turn < 40; turn++) {
      sound.play('card lands');
      audio.now += 0.6;
    }
    expect(new Set(audio.files).size).toBeGreaterThan(3);
    const twice = audio.played.filter(({ file }, at) => file === audio.played[at - 1]?.file);
    expect(twice).toEqual([]);
    expect(new Set(audio.played.map(({ rate }) => rate)).size).toBeGreaterThan(3);
    for (const { rate } of audio.played) expect(Math.abs(rate - 1)).toBeLessThanOrEqual(0.04);
  });

  test('comes from the side it’s asked to, and softer from further away', async () => {
    await begin();
    const from = (pan?: number, volume = 1) => {
      audio.now += 1;
      sound.play('chip lands', pan === undefined ? {} : { pan, volume });
      const { side, loudest } = audio.played.at(-1)!;
      return { side: side(), loud: loudest() };
    };
    expect([from(0.44), from(-0.44), from(-0.22), from()].map(({ side }) => side)).toEqual([
      0.44, -0.44, -0.22, 0,
    ]);
    // It's a little louder or softer every time, but never by this much.
    expect(from(0, 0.5).loud).toBeLessThan(from().loud * 0.7);
  });

  test('that can’t play right now is left out, and never comes later', async () => {
    const quiet: [string, () => void, () => void][] = [
      ['muted', () => sound.set({ muted: true }), () => sound.set({ muted: false })],
      ['paused', () => sound.hold('table', true), () => sound.hold('table', false)],
      ['in another tab', () => sound.hold(HIDDEN, true), () => sound.hold(HIDDEN, false)],
      ['turned down', () => sound.set({ table: 0 }), () => sound.set({ table: 7 })],
    ];
    await begin();
    const heard: string[] = [];
    for (const [why, on, off] of quiet) {
      on();
      // At once, and also when everything has faded.
      sound.play('card lands');
      await pass(1_000);
      sound.play('card lands');
      if (audio.played.length > 0) heard.push(`while it’s ${why}`);
      off();
      await pass(1_000);
      if (audio.played.length > 0) heard.push(`after it was ${why}`);
      sound.play('card lands');
      if (audio.played.length !== 1) heard.push(`nothing once it’s no longer ${why}`);
      audio.played.length = 0;
    }
    expect(heard).toEqual([]);
  });

  test('that’s due while everything is coming back is still heard, but never late', async () => {
    await begin();
    /** Comes back from a pause, with a card that lands right away. */
    const back = async (wait: number, meanwhile: (stop: () => void) => void = () => {}) => {
      sound.hold('table', true);
      await pass(1_000);
      audio.played.length = 0;
      audio.slowToStart = true;
      sound.hold('table', false);
      meanwhile(sound.play('card lands'));
      await pass(wait);
      expect(audio.files).toEqual([]);
      audio.start();
      await settled();
      audio.slowToStart = false;
      return audio.played.length;
    };
    expect(await back(SOON / 3)).toBe(1);
    expect(await back(SOON * 2)).toBe(0);
    // It can still be cut short before it's there, and after.
    expect(await back(SOON / 3, (stop) => stop())).toBe(0);
    let stop = () => {};
    expect(await back(SOON / 3, (stopIt) => (stop = stopIt))).toBe(1);
    stop();
    expect(audio.on).toEqual([]);
  });

  test('that’s over is forgotten, even when it’s cut short after that', async () => {
    await begin();
    const stop = sound.play('card slides');
    const [slide] = audio.played;
    slide!.end();
    stop();
    sound.hold('table', true);
    await pass(1_000);
    expect(slide!.stopped).toBeNull();
  });

  test('that comes many times in one moment is one sound', async () => {
    await begin();
    // A page that was frozen gets ten taps at once, and the sound's own clock knows it.
    for (let tap = 0; tap < 10; tap++) sound.play('chip lands');
    expect(audio.files).toHaveLength(1);
    // A quick hand is no burst.
    audio.now += 0.1;
    sound.play('chip lands');
    expect(audio.files).toHaveLength(2);
  });

  test('that’s cut off by a pause doesn’t finish after it', async () => {
    const quiet: [() => void, () => void][] = [
      [() => sound.set({ muted: true }), () => sound.set({ muted: false })],
      [() => sound.hold('table', true), () => sound.hold('table', false)],
    ];
    await begin();
    for (const [on, off] of quiet) {
      sound.play('chips spill');
      await pass(100);
      on();
      expect(audio.played.at(-1)!.stopped).toBeCloseTo(audio.now, 1);
      off();
      await pass(1_000);
    }
  });

  test('that’s cut short the moment it starts doesn’t get loud first', async () => {
    await begin();
    sound.play('riffle')();
    const [riffle] = audio.played;
    expect(riffle!.loudest()).toBeLessThanOrEqual(SOUNDS.riffle.volume);
    expect(riffle!.volume()).toBe(0);
  });

  test('that didn’t load is silence, and the others still play', async () => {
    for (const { file } of RECORDINGS) {
      if (file.startsWith('card-lands')) audio.missing.add(file);
      if (file.startsWith('chip-lands') && file !== 'chip-lands-3') audio.broken.add(file);
    }
    audio.missing.add('room-reno').add('music-reno');
    await begin();
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    sound.play('card lands');
    sound.play('chip lands');
    audio.now += 1;
    sound.play('chip lands');
    expect(audio.files).toEqual(['chip-lands-3', 'chip-lands-3']);
  });

  test('that never comes holds up nothing but itself', async () => {
    audio.slow.add('deck-down-3').add('room-reno');
    sound.goTo('reno');
    await begin();
    expect(audio.files).toEqual([]);
    await pass(PATIENCE);
    sound.play('card lands');
    await pass(BEFORE_A_TUNE);
    expect(audio.files.map((file) => file.replace(/-\d$/, ''))).toEqual([
      'card-lands',
      'music-reno',
    ]);
  });
});

describe('a place', () => {
  test('gives way to the next one, and carries on where it’s the same', async () => {
    await begin();
    sound.goTo('kitchen');
    await pass(BEFORE_A_TUNE);
    expect(audio.on).toEqual(['room-kitchen', 'music-kitchen']);
    // The same kitchen with another calendar.
    sound.goTo('kitchenInApril');
    await pass(BEFORE_A_TUNE);
    expect(audio.files).toEqual(['room-kitchen', 'music-kitchen']);
    sound.goTo('club');
    await settled();
    expect(audio.on).toEqual(['room-club']);
    // The old one takes its time to go.
    expect(audio.played[0]!.stopped! - audio.now).toBeGreaterThan(1);
    // A black screen is silent.
    sound.goTo('dark');
    await pass(BEFORE_A_TUNE);
    expect(audio.on).toEqual([]);
  });

  test('that’s left while nothing can be heard doesn’t come back to say goodbye', async () => {
    // Left right after muting, long after it, and just before it.
    for (const [before, after] of [
      [-1, 0],
      [-1, 1_000],
      [500, -1],
    ] as const) {
      audio = new FakeAudio();
      sound = audio.sound();
      await begin();
      sound.goTo('kitchen');
      await pass(BEFORE_A_TUNE);
      if (before >= 0) {
        sound.goTo('dark');
        await pass(before);
      }
      sound.set({ muted: true });
      const muted = audio.now;
      if (after >= 0) {
        await pass(after);
        sound.goTo('dark');
        await settled();
      }
      const until = audio.played.map(
        ({ stopped }) => (stopped ?? Infinity) - Math.max(muted, audio.now),
      );
      expect(audio.files).toEqual(['room-kitchen', 'music-kitchen']);
      expect(Math.max(...until), `${before}, ${after}`).toBeLessThan(0.05);
    }
  });

  test('that somebody goes through while it’s muted isn’t downloaded, and the last one is there after', async () => {
    await begin();
    sound.goTo('kitchen');
    await pass(BEFORE_A_TUNE);
    sound.set({ muted: true });
    const before = [...audio.fetched];
    sound.goTo('club');
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    expect(audio.fetched).toEqual(before);
    sound.set({ muted: false });
    await pass(BEFORE_A_TUNE);
    expect(audio.on).toEqual(['room-reno', 'music-reno']);
  });

  test('that hasn’t changed leaves the band its rest', async () => {
    await begin();
    sound.goTo('kitchen');
    await pass(BEFORE_A_TUNE);
    audio.played[1]!.end();
    await pass(1_000);
    sound.goTo('kitchenInApril');
    sound.wake();
    await pass(BETWEEN_TUNES / 2);
    expect(audio.files).toEqual(['room-kitchen', 'music-kitchen']);
  });

  test('that’s left before its room has loaded is never heard', async () => {
    await begin();
    audio.slow.add('room-club');
    sound.goTo('kitchen');
    sound.goTo('club');
    await settled();
    sound.goTo('reno');
    await settled();
    expect(audio.fetched).toContain('room-club');
    audio.arrive('room-club');
    await settled();
    expect(audio.files).toEqual(['room-reno']);
  });

  test('has a room that goes around where the list says', async () => {
    await begin();
    sound.goTo('reno');
    await settled();
    const { loop } = RECORDINGS.find(({ file }) => file === 'room-reno') as { loop: number };
    const [room] = audio.played;
    // Exactly as long, or it would drift out of step with its own join.
    expect(room!.loop!.end - room!.loop!.start).toBeCloseTo(loop, 6);
    expect(room!.rate).toBe(1);
  });

  test('has music that comes, goes, and leaves a long rest before it comes again', async () => {
    await begin();
    sound.goTo('reno');
    await settled();
    const music = () => audio.played.filter(({ file }) => file.startsWith('music'));
    expect(music()).toHaveLength(0);
    await pass(BEFORE_A_TUNE);
    expect(music()).toHaveLength(1);
    await pass(98_000);
    music()[0]!.end();
    await pass(BETWEEN_TUNES - 100);
    expect(music()).toHaveLength(1);
    await pass(100);
    expect(music()).toHaveLength(2);
  });

  test('starts no music while everything is on hold', async () => {
    await begin();
    sound.goTo('reno');
    await settled();
    sound.hold('table', true);
    await pass(BEFORE_A_TUNE * 3);
    expect(audio.on).toEqual(['room-reno']);
    sound.hold('table', false);
    await pass(BEFORE_A_TUNE);
    expect(audio.on).toEqual(['room-reno', 'music-reno']);
  });
});

describe('going quiet', () => {
  test('stops everything where it is, and carries on from there', async () => {
    await begin();
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    const volumes = () => audio.played.map(({ volume }) => volume());
    for (const on of [() => sound.hold('table', true), () => sound.set({ muted: true })]) {
      on();
      expect(volumes()).toEqual([0, 0]);
      await pass(1_000);
      expect(audio.state).toBe('suspended');
    }
    // Only one of the two reasons is gone.
    sound.set({ muted: false });
    await pass(1_000);
    expect(audio.state).toBe('suspended');
    sound.hold('table', false);
    await pass(1_000);
    expect(audio.state).toBe('running');
    expect(Math.min(...volumes())).toBeGreaterThan(0);
    // The same ones, and not from the beginning.
    expect(audio.files).toEqual(['room-reno', 'music-reno']);
  });

  test('a new volume can be heard behind the settings for a moment, and only that kind', async () => {
    await begin();
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    sound.hold('table', true);
    await pass(1_000);
    const [room, music] = audio.played;
    sound.sample('room');
    await settled();
    expect(audio.state).toBe('running');
    expect(room!.volume()).toBeGreaterThan(0);
    expect(music!.volume()).toBe(0);
    await pass(SAMPLE + 1_000);
    expect(audio.state).toBe('suspended');
    // The table has nothing to be heard by itself, so it gets a chip.
    sound.sample('table');
    await settled();
    expect(audio.files.at(-1)).toMatch(/^chip-lands/);
    // Not for somebody who has muted it, or who isn't looking.
    await pass(SAMPLE + 1_000);
    for (const on of [() => sound.hold(HIDDEN, true), () => sound.set({ muted: true })]) {
      on();
      sound.sample('table');
      await pass(100);
    }
    expect(audio.played).toHaveLength(3);
    expect(audio.state).toBe('suspended');
  });

  test('a sample ends when the settings close, whatever else is on hold', async () => {
    await begin();
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    sound.hold('table', true);
    sound.sample('room');
    await settled();
    expect(audio.played[0]!.volume()).toBeGreaterThan(0);
    // They were closed by turning the phone upright, so the table is still on hold.
    sound.sample(null);
    expect(audio.played[0]!.volume()).toBe(0);
  });

  test('moving a volume gives a few chips and not a hail of them', async () => {
    await begin();
    sound.hold('table', true);
    for (let step = 0; step < 10; step++) {
      sound.set({ table: step });
      sound.sample('table');
      await pass(30);
    }
    const lastStep = audio.now - 0.03;
    await pass(1_000);
    expect(audio.files.length).toBeLessThan(4);
    // However quick it was, there's one at the volume where it was left.
    expect(audio.played.at(-1)!.at).toBeGreaterThan(lastStep);

    // Unless the settings are gone by then.
    audio.played.length = 0;
    for (const kind of ['table', 'table', null] as const) {
      sound.sample(kind);
      await settled();
    }
    sound.hold('table', false);
    await pass(1_000);
    expect(audio.files.length).toBe(1);
  });

  test('unmuting in the settings is enough to hear what’s set there', async () => {
    sound.set({ muted: true });
    await begin();
    sound.hold('table', true);
    // Nothing has been downloaded yet, and that takes a moment.
    const chips = RECORDINGS.map(({ file }) => file).filter((file) => file.startsWith('chip-l'));
    for (const file of chips) audio.slow.add(file);
    sound.set({ muted: false });
    sound.sample('table');
    await settled();
    for (const file of chips) audio.arrive(file);
    await settled();
    expect(audio.files).toHaveLength(1);
    expect(audio.played[0]!.volume()).toBeGreaterThan(0);
  });

  test('each kind has a volume of its own', async () => {
    await begin();
    sound.goTo('reno');
    await pass(BEFORE_A_TUNE);
    const [room, music] = audio.played;
    const before = [room!.volume(), music!.volume()];
    sound.set({ music: 0 });
    expect(music!.volume()).toBe(0);
    expect(room!.volume()).toBe(before[0]);
    sound.set({ music: 10, room: 2 });
    expect(music!.volume()).toBeGreaterThan(before[1]!);
    expect(room!.volume()).toBeLessThan(before[0]!);
  });
});
