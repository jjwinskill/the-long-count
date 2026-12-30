import { describe, expect, test } from 'vitest';
import {
  AID_SETTINGS,
  AIDS,
  askFor,
  canAskFor,
  changeAids,
  isShown,
  newHelp,
  putAway,
  type Aid,
  type Aids,
  type AidSetting,
} from './aids.ts';

/** Every aid the same, except where it says otherwise. */
function aids(all: AidSetting, some: Partial<Aids> = {}): Aids {
  return { ...(Object.fromEntries(AIDS.map((aid) => [aid, all])) as Aids), ...some };
}

const shownNow = (help: ReturnType<typeof newHelp>, checking = false) =>
  AIDS.filter((aid) => isShown(help, aid, checking));
const askable = (help: ReturnType<typeof newHelp>, checking = false) =>
  AIDS.filter((aid) => canAskFor(help, aid, checking));

describe('an aid', () => {
  test('is always there, there on request, or gone, whatever the other four are', () => {
    // All 243 ways to set the five of them.
    let ways: AidSetting[][] = [[]];
    for (let aid = 0; aid < AIDS.length; aid++) {
      ways = ways.flatMap((way) => AID_SETTINGS.map((setting) => [...way, setting]));
    }
    const of = (way: AidSetting[], setting: AidSetting) =>
      AIDS.filter((_, index) => way[index] === setting);
    const wrong = ways.filter((way) => {
      const help = newHelp(Object.fromEntries(AIDS.map((aid, at) => [aid, way[at]!])) as Aids);
      const before = [shownNow(help), askable(help)];
      const could = AIDS.filter((aid) => askFor(help, aid, false));
      const after = [shownNow(help), askable(help)];
      const right = [
        [of(way, 'always'), of(way, 'on request')],
        [AIDS.filter((_, index) => way[index] !== 'gone'), []],
      ];
      return (
        JSON.stringify([before, after]) !== JSON.stringify(right) ||
        JSON.stringify(could) !== JSON.stringify(of(way, 'on request'))
      );
    });
    expect(ways.length).toBe(243);
    expect(wrong).toEqual([]);
  });

  test('that was asked for stays until the next move, and then has to be asked for again', () => {
    const help = newHelp(aids('gone', { 'running count': 'on request', 'true count': 'always' }));
    expect(askFor(help, 'running count', false)).toBe(true);
    expect(shownNow(help)).toEqual(['running count', 'true count']);
    putAway(help);
    expect(help.asked).toEqual([]);
    expect(shownNow(help)).toEqual(['true count']);
    expect(askable(help)).toEqual(['running count']);
  });

  test('that is taken away is gone at once, even if it was just asked for', () => {
    const help = newHelp(aids('on request'));
    for (const aid of ['running count', 'bet advice'] as const) askFor(help, aid, false);
    changeAids(help, aids('on request', { 'running count': 'gone' }));
    expect(shownNow(help)).toEqual(['bet advice']);
    // It isn't there by itself when it can be asked for again.
    changeAids(help, aids('on request'));
    expect(shownNow(help)).toEqual(['bet advice']);
  });

  test('is only asked for once at a time, so that a second tap costs nothing', () => {
    const help = newHelp(aids('on request'));
    expect([1, 2].map(() => askFor(help, 'bet advice', false))).toEqual([true, false]);
    expect(help.asked).toEqual(['bet advice']);
  });

  test('is hidden while the count is checked, and cannot be asked for then', () => {
    const always = newHelp(aids('always'));
    expect([shownNow(always).length, shownNow(always, true)]).toEqual([5, []]);
    const help = newHelp(aids('on request'));
    expect(askable(help, true)).toEqual([]);
    expect(AIDS.filter((aid: Aid) => askFor(help, aid, true))).toEqual([]);
    // Trying didn't leave anything behind for afterward.
    expect(shownNow(help)).toEqual([]);
  });
});
