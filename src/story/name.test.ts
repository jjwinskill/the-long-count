import { expect, test } from 'vitest';
import { letters, LONGEST_NAME, nameProblem, tidyName } from './name.ts';

const FAMILY = '👨‍👩‍👧‍👦';
const accept = (name: string) => nameProblem(name) === null;

test('letters are counted as a person counts them', () => {
  const names: [string, number][] = [
    ['Zoë', 3],
    ['Zoe\u0308', 3],
    [FAMILY, 1],
    ['👋🏽', 1],
    ['🏴󠁧󠁢󠁥󠁮󠁧󠁿', 1],
    ['🇨🇦', 1],
    ['नमस्ते', 3],
    // To a computer each of these is one letter, and it would run off the screen.
    [Array(8).fill('👩').join('\u200d'), 8],
    ['🏽'.repeat(300), 300],
    [`${'क्'.repeat(100)}क`, 101],
    [`ก${'ำ'.repeat(300)}`, 301],
    ['ᄀ'.repeat(300), 300],
    // A real one: "hope" in Burmese.
    ['မျှော်', 2],
  ];
  for (const [name, count] of names) expect([name, letters(name).length]).toEqual([name, count]);
});

test('twenty letters are fine, and twenty-one aren’t, whatever they’re made of', () => {
  for (const letter of ['a', 'W', 'é', 'e\u0301', FAMILY, '🇨🇦', '王', '⸻']) {
    expect([letter, accept(letter.repeat(LONGEST_NAME))]).toEqual([letter, true]);
    expect([letter, accept(letter.repeat(LONGEST_NAME + 1))]).toEqual([letter, false]);
  }
});

test('a name with nothing in it to read is refused', () => {
  const nothing = {
    empty: '',
    spaces: '    ',
    'other spaces': '\u00a0\u2003\u3000\t\n',
    'zero-width spaces': '\u200b\u200b',
    'joiners alone': '\u200d\u200c',
    'direction marks': '\u202e\u2066\u200f',
    'a braille blank': '\u2800\u2800',
    'a Hangul filler': '\u3164\u115f\uffa0',
    'a soft hyphen': '\u00ad',
    'marks with no letter': '\u0301\u0302',
    'a variation selector': '\ufe0f',
    'half a character': '\ud83d',
  };
  expect(Object.entries(nothing).filter(([, name]) => accept(name))).toEqual([]);
});

test('ordinary and unusual names are kept as they were typed', () => {
  const names = [
    'Sam',
    'Mary Jo',
    'O’Brien',
    'Łukasz',
    'Nguyễn Thị',
    'محمد',
    'יוסף',
    '王小明',
    'X',
    '7',
    '🎰',
    FAMILY,
    '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    '<b>Al</b>',
    '{name}',
    '$&',
  ];
  expect(names.map(tidyName)).toEqual(names);
  expect(names.filter((name) => !accept(name))).toEqual([]);
});

test('a name is tidied: spaces, hidden characters, and piles of marks', () => {
  expect(tidyName('  Mary \n  Jo  ')).toBe('Mary Jo');
  expect(tidyName('A\u202enna\u200b')).toBe('Anna');
  expect(tidyName('Zoe\u0308')).toBe('Zoë');
  expect(tidyName(`Z${'\u0336'.repeat(40)}`)).toBe(`Z${'\u0336'.repeat(4)}`);
  // A ring that would go around whatever is before the name.
  expect(tidyName('\u20ddAl')).toBe('Al');
  // One character that is really a sentence is written out, and then it's too long.
  expect(nameProblem('\ufdfd\ufdfd')).toMatch(/letters/);
});

test('a refusal says what to do about it', () => {
  expect(nameProblem('')).not.toBe(nameProblem('   '));
  expect(nameProblem('a'.repeat(23))).toContain('23 letters');
});
