import { expect, test } from 'vitest';
import { lessonsUpTo, PARTS, partsFor } from './parts.ts';

const PLAIN = { straight: false, before: null, from: null };
type Where = Parameters<typeof partsFor>[0];
const at = (level: number, change: Partial<Where> = {}): Where => ({
  step: 'lesson',
  level,
  from: 1,
  triesBefore: 0,
  known: [],
  ...change,
});
/** The names of what comes, and "a screen" for what has none. */
const names = (...asked: Parameters<typeof partsFor>) =>
  partsFor(...asked).map((part) =>
    'scene' in part ? `scene ${part.scene}` : 'lesson' in part ? part.lesson : 'a screen',
  );

test('before a level everything comes in its order, and before another try only the lessons', () => {
  expect(names(at(3), PLAIN)).toEqual([
    'two-at-a-time',
    'a-whole-hand',
    'scene the-club',
    'a screen',
  ]);
  expect(names(at(3, { triesBefore: 1 }), PLAIN)).toEqual(['two-at-a-time', 'a-whole-hand']);
  expect(names(at(9), PLAIN)).toEqual([]);
  expect(names(at(3), { ...PLAIN, straight: true })).toEqual([]);
});

test('the lessons about the pit boss are only there while he is, and nothing moves without them', () => {
  const [watched, alone] = [names(at(7), PLAIN), names(at(7), PLAIN, false)];
  expect(watched).toEqual([...alone, 'gus', 'sit-or-walk']);
  expect(alone).toEqual(['scene one-week', 'the-tray', 'half-decks']);
  // A part is kept by its number. So at every level what may be left out is at the end.
  for (const level of Object.keys(PARTS).map(Number)) {
    const [all, rest] = [names(at(level), PLAIN), names(at(level), PLAIN, false)];
    expect(all.slice(0, rest.length)).toEqual(rest);
    const again = (isWatched: boolean) => names(at(level, { triesBefore: 1 }), PLAIN, isWatched);
    expect(again(true).slice(0, again(false).length)).toEqual(again(false));
  }
  // And nobody finds one in the list that's about somebody who isn't there.
  expect(lessonsUpTo(7, false).at(-1)!.lessons).toEqual(['the-tray', 'half-decks']);
  expect(lessonsUpTo(7).at(-1)!.lessons).toHaveLength(4);
});

test('a lesson that somebody has shown they can do without is left out, and nothing else is', () => {
  const known = ['doubling', 'insurance'];
  expect(names(at(1, { known }), PLAIN)).toEqual([
    'scene opening',
    'a screen',
    'hit-or-stand',
    'aces',
    'splitting',
  ]);
  // Whoever has failed may need every one of them after all.
  expect(names(at(1, { known, triesBefore: 1 }), PLAIN)).toHaveLength(5);
});

test('after a level there’s its last scene, once, and nothing at any other moment', () => {
  expect(names(at(6, { step: 'montage' }), PLAIN)).toEqual(['scene last-night']);
  expect(names(at(5, { step: 'montage' }), PLAIN)).toEqual([]);
  expect(names(at(1, { step: 'montage' }), PLAIN)).toEqual([]);
  for (const step of ['table', 'report card', 'the end for now'] as const) {
    expect(names(at(3, { step }), PLAIN)).toEqual([]);
  }
});

test('a scene that’s asked for by the address comes last, at that level and at no other', () => {
  const asked = { straight: false, before: 'opening', from: 4 };
  expect(names(at(4), asked).at(-1)).toBe('scene opening');
  expect(names(at(4), asked)).toHaveLength(PARTS[4]!.before!.length + 1);
  expect(names(at(5), asked)).not.toContain('scene opening');
});

test('the list has the lessons of every level so far, and no level without any', () => {
  expect(lessonsUpTo(1).map(({ level }) => level)).toEqual([1]);
  expect(lessonsUpTo(3).map(({ level }) => level)).toEqual([1, 2, 3]);
  expect(lessonsUpTo(3).at(-1)!.lessons).toEqual(['two-at-a-time', 'a-whole-hand']);
  // Level 9 has none yet, so whoever waits there sees those up to level 8.
  for (const { lessons } of lessonsUpTo(9)) expect(lessons.length).toBeGreaterThan(0);
});
