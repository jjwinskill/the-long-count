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
  expect(names(at(6), PLAIN)).toEqual([]);
  expect(names(at(3), { ...PLAIN, straight: true })).toEqual([]);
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
  // Level 6 has none yet, so whoever waits there sees those of Hot Springs.
  for (const { lessons } of lessonsUpTo(9)) expect(lessons.length).toBeGreaterThan(0);
});
