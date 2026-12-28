import { describe, expect, test } from 'vitest';
import { FakeAudio } from './testing/fake-audio.ts';
import { KEPT_AS, readVolumes, USUAL_VOLUMES, type Keeper } from './volumes.ts';

describe('what the player has set', () => {
  test('is there again next time', () => {
    const audio = new FakeAudio();
    const sound = audio.sound();
    expect(sound.volumes).toEqual(USUAL_VOLUMES);
    sound.set({ muted: true, music: 3 });
    sound.set({ room: 0 });
    expect(audio.sound().volumes).toEqual({ muted: true, table: 7, room: 0, music: 3 });
  });

  test('follows a change made somewhere else, such as another tab', () => {
    const audio = new FakeAudio();
    const [here, there] = [audio.sound(), audio.sound()];
    there.set({ muted: true });
    here.readAgain();
    here.set({ music: 3 });
    expect(audio.sound().volumes).toEqual({ ...USUAL_VOLUMES, muted: true, music: 3 });
  });

  test('is as usual wherever what was kept makes no sense', () => {
    const read = (kept: string) => readVolumes({ getItem: () => kept, setItem: () => {} });
    for (const kept of ['', '{', 'null', '7', '[]', '"loud"']) {
      expect(read(kept), kept).toEqual(USUAL_VOLUMES);
    }
    expect(read('{"muted":"yes","table":11,"room":-1,"music":4}')).toEqual({
      ...USUAL_VOLUMES,
      music: 4,
    });
  });

  test('can be changed where the browser keeps nothing', () => {
    const blocked: Keeper = {
      getItem: () => {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
      setItem: () => {
        throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
      },
    };
    for (const keeper of [blocked, null]) {
      const sound = new FakeAudio().sound(keeper);
      sound.set({ muted: true });
      expect(sound.volumes).toEqual({ ...USUAL_VOLUMES, muted: true });
    }
  });

  test('is kept apart from the game itself', () => {
    const audio = new FakeAudio();
    audio.kept.set('the-long-count', 'a saved game');
    audio.sound().set({ muted: true });
    expect([...audio.kept.keys()]).toEqual(['the-long-count', KEPT_AS]);
    expect(audio.kept.get('the-long-count')).toBe('a saved game');
  });
});
