import { describe, expect, test } from 'vitest';
import { LAST_NIGHT, LEVELS, type LevelPace } from './levels.ts';
import type { Aided } from './note.ts';
import { newStreak, noteCount, paceAfter, type Streak } from './streak.ts';
import { check } from './testing/notes.ts';

/** What somebody answers one after the other: right, wrong, or right after asking what it was. */
type Answers = string;

function after(pace: LevelPace, answers: Answers): { streak: Streak; paces: LevelPace[] } {
  const streak = newStreak();
  const paces = [...answers].map((answer) => {
    const aided: Aided = answer === '?' ? 'asked for' : 'no';
    noteCount(streak, { pace }, check(answer !== 'x', 'running count', aided));
    return paceAfter({ pace }, streak);
  });
  return { streak, paces };
}

describe('right counts in a row', () => {
  test('make the dealer one speed faster for every three, up to full speed and no further', () => {
    const { paces, streak } = after('slow', '✓✓✓✓✓✓✓✓✓✓✓✓');
    expect(paces).toEqual([
      ...['slow', 'slow', 'medium'],
      ...['medium', 'medium', 'brisk'],
      ...['brisk', 'brisk', 'full'],
      ...['full', 'full', 'full'],
    ]);
    expect(streak).toEqual({ inARow: 12, faster: 3, changed: null });
    // It says so at the moment it happens, and not once more at the next one.
    const changes = ['✓✓', '✓✓✓', '✓✓✓✓'].map((answers) => after('slow', answers).streak.changed);
    expect(changes).toEqual([null, 'faster', null]);
  });

  test('begin again after a wrong one, which slows the dealer down by one speed', () => {
    expect(after('slow', '✓✓✓✓✓✓✓x').streak).toEqual({ inARow: 0, faster: 1, changed: 'slower' });
    expect(after('slow', '✓✓✓✓✓✓✓x✓✓✓').paces.slice(-4)).toEqual([
      'medium',
      'medium',
      'medium',
      'brisk',
    ]);
    // One wrong answer in between, and two and two aren't four.
    expect(after('slow', '✓✓x✓✓').streak).toEqual({ inARow: 2, faster: 0, changed: null });
  });

  test('never make a dealer slower than the level begins', () => {
    for (const { pace } of [...LEVELS, LAST_NIGHT]) {
      const { paces, streak } = after(pace, 'xx✓✓✓xxxx');
      expect(paces.slice(0, 2)).toEqual([pace, pace]);
      expect([paces.at(-1), streak.faster]).toEqual([pace, 0]);
      expect(streak.changed).toBeNull();
    }
  });

  test('change nothing where every card waits for a tap, or where it’s full speed already', () => {
    for (const pace of ['tap', 'full'] as const) {
      const { paces, streak } = after(pace, '✓✓✓✓✓✓✓✓✓');
      expect(new Set(paces)).toEqual(new Set([pace]));
      // They're still counted.
      expect(streak).toEqual({ inARow: 9, faster: 0, changed: null });
    }
    // One speed below it there's only one step.
    expect(after('brisk', '✓✓✓✓✓✓').streak).toMatchObject({ faster: 1, changed: null });
  });

  test('don’t grow by a count that was asked for, and don’t end by it either', () => {
    expect(after('slow', '✓✓??').streak).toEqual({ inARow: 2, faster: 0, changed: null });
    expect(after('slow', '✓✓??✓').streak).toEqual({ inARow: 3, faster: 1, changed: 'faster' });
    expect(after('slow', '✓✓✓?').streak.changed).toBeNull();
  });
});
