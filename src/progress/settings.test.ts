import { describe, expect, test } from 'vitest';
import { PlayerSettings, USUAL_SETTINGS, type Settings } from './settings.ts';

/** Where everybody's are, from the first release on. Another name would lose them all. */
const PLACE = 'the-long-count.settings';

/** The browser's storage, which can be full. */
class Drawer {
  text: string | null;
  full = false;
  constructor(text: string | null = null) {
    this.text = text;
  }
  getItem(key: string): string | null {
    return key === PLACE ? this.text : null;
  }
  setItem(key: string, text: string): void {
    if (this.full) throw new Error('There’s no room.');
    if (key === PLACE) this.text = text;
  }
}

const OTHERS: Settings = {
  reduceMotion: true,
  heat: false,
  talk: false,
  pace: 'full',
  speedsUp: false,
};

describe('the player’s settings', () => {
  test('are the usual ones until something is set, and then they’re there for the next page', () => {
    const drawer = new Drawer();
    const first = new PlayerSettings(drawer);
    expect(first.all).toEqual({
      reduceMotion: null,
      heat: true,
      talk: true,
      pace: 'medium',
      speedsUp: true,
    });
    expect(first.has('heat')).toBe(false);
    for (const name of ['reduceMotion', 'heat', 'talk', 'pace', 'speedsUp'] as const) {
      const value = OTHERS[name];
      first.set({ [name]: value });
      const next = new PlayerSettings(drawer);
      expect(next.all).toEqual(first.all);
      expect([name, next.has(name)]).toEqual([name, true]);
      expect(next.all[name]).toBe(value);
    }
    expect(first.all).toEqual(OTHERS);
    // Following the computer again is a choice too.
    first.set({ reduceMotion: null });
    const last = new PlayerSettings(drawer);
    expect([last.all.reduceMotion, last.has('reduceMotion')]).toEqual([null, true]);
  });

  test('that are damaged are the usual ones, and the others stay as they were set', () => {
    const read = (kept: string | null) => new PlayerSettings(new Drawer(kept)).all;
    const kept = JSON.stringify({ ...OTHERS, reduceMotion: 'yes', pace: 'fast' });
    expect(read(kept)).toEqual({ ...OTHERS, reduceMotion: null, pace: 'medium' });
    expect(read(JSON.stringify({ ...OTHERS, heat: 0, talk: null, speedsUp: 'no' }))).toEqual({
      ...OTHERS,
      heat: true,
      talk: true,
      speedsUp: true,
    });
    for (const nonsense of [null, '', '{', 'null', '3', '"heat"']) {
      expect([nonsense, read(nonsense)]).toEqual([nonsense, USUAL_SETTINGS]);
    }
    const damaged = new PlayerSettings(new Drawer('{"heat":0}'));
    expect(damaged.has('heat')).toBe(false);
  });

  test('of every dealing speed there is are kept', () => {
    const speeds = (['tap', 'slow', 'medium', 'brisk', 'full'] as const).map((pace) => {
      const drawer = new Drawer();
      new PlayerSettings(drawer).set({ pace });
      return [pace, new PlayerSettings(drawer).all.pace];
    });
    expect(speeds.every(([set, kept]) => set === kept)).toBe(true);
    expect(speeds.length).toBe(5);
  });

  test('that another page has set since stay, and so does anything a later version has added', () => {
    const drawer = new Drawer();
    const [one, other] = [new PlayerSettings(drawer), new PlayerSettings(drawer)];
    one.set({ heat: false });
    other.set({ talk: false });
    expect(other.all).toMatchObject({ heat: false, talk: false });
    // The first one hasn't heard of it yet.
    expect(one.all).toMatchObject({ heat: false, talk: true });
    one.readAgain();
    expect(one.all).toMatchObject({ heat: false, talk: false });

    drawer.text = JSON.stringify({ version: 2, heat: false, voices: 'on' });
    other.set({ pace: 'slow' });
    expect(JSON.parse(drawer.text)).toMatchObject({ heat: false, voices: 'on', pace: 'slow' });
  });

  test('say what version they are, for whoever changes them later', () => {
    const drawer = new Drawer();
    new PlayerSettings(drawer).set({ heat: false });
    expect(JSON.parse(drawer.text!)).toEqual({ version: 1, heat: false });
  });

  test('go for this page when nothing can be kept, and say that they won’t last', () => {
    const drawer = new Drawer();
    drawer.full = true;
    for (const settings of [new PlayerSettings(null), new PlayerSettings(drawer)]) {
      expect(settings.isKept).toBe(true);
      settings.set({ heat: false });
      settings.set({ talk: false });
      expect(settings.all).toMatchObject({ heat: false, talk: false });
      expect(settings.isKept).toBe(false);
    }
    const again = new PlayerSettings(drawer);
    again.set({ heat: false });
    drawer.full = false;
    again.set({ talk: false });
    expect(again.isKept).toBe(true);
    expect(new PlayerSettings(drawer).all).toMatchObject({ heat: false, talk: false });
  });

  test('tell whoever listens, and are the same object for as long as nothing has changed', () => {
    const settings = new PlayerSettings(new Drawer());
    let told = 0;
    const stop = settings.subscribe(() => (told += 1));
    const before = settings.all;
    settings.set({ heat: true });
    expect([told, settings.all === before]).toEqual([1, true]);
    settings.set({ heat: false });
    expect([told, settings.all === before]).toEqual([2, false]);
    settings.readAgain();
    expect(told).toBe(3);
    stop();
    settings.set({ heat: true });
    expect(told).toBe(3);
  });
});
