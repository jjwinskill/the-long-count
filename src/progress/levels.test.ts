import { expect, test } from 'vitest';
import { exactNumbers, TAUGHT_NUMBERS } from '../counting/count-plays.ts';
import { LAST_NIGHT, LEVELS, showsDecksLeft } from './levels.ts';

test('wherever the count-based plays are judged, only the numbers that the levels teach are right', () => {
  const levels = [...LEVELS, LAST_NIGHT].filter(({ playsBy }) => playsBy === 'count-based plays');
  expect(levels.map(({ level, rules }) => [level, rules.decks])).toEqual([
    [8, 2],
    [9, 4],
    [10, 4],
  ]);
  for (const { rules } of levels) expect(exactNumbers(rules)).toBe(TAUGHT_NUMBERS);
});

test('the decks left are only said where dividing by them has been taught, and judging them hasn’t', () => {
  const said = [...LEVELS, LAST_NIGHT].filter(showsDecksLeft).map(({ level }) => level);
  expect(said).toEqual([6]);
});
