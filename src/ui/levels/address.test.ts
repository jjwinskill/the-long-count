import { expect, test } from 'vitest';
import { decksOf } from '../../engine/card.ts';
import { FINISHED_LEVEL } from '../../progress/levels.ts';
import { readAsked } from './address.ts';

test('an address with only the story in it is the game itself, and with a number it’s that level', () => {
  expect(readAsked('?story')).toEqual({
    from: null,
    seed: null,
    firstShoe: null,
    pace: null,
    reduceMotion: null,
    before: null,
    straight: false,
    freePlay: false,
    finished: FINISHED_LEVEL,
  });
  const from = ['1', '6', '9', '0', '10', '-1', '1.5', 'six', ''].map(
    (level) => readAsked(`?story=${level}`).from,
  );
  expect(from).toEqual([1, 6, 9, null, null, null, null, null, null]);
});

test('the rest of it sets up a level to try out', () => {
  const asked = readAsked('?story=6&seed=7&shoe=A 10,6&pace=full&motion=reduced&before=opening');
  expect(asked).toMatchObject({ from: 6, seed: 7, pace: 'full', reduceMotion: true });
  expect([asked.before, asked.straight]).toEqual(['opening', false]);
  expect(readAsked('?story=2&straight').straight).toBe(true);
  expect(readAsked('?free-play&seed=3')).toMatchObject({ freePlay: true, from: null, seed: 3 });
  const shoe = asked.firstShoe!(decksOf(2));
  // After the one that's burned.
  expect(shoe.slice(1, 4).map(({ rank }) => rank)).toEqual(['A', '10', '6']);
  expect(shoe).toHaveLength(104);
  const other = readAsked('?story=6&seed=x&pace=quick&motion=full');
  expect(other).toMatchObject({ seed: null, pace: null, reduceMotion: false });
  const seeds = ['0', '1964', '12x', 'x12', '-3', '1.5', '1234567890'].map(
    (seed) => readAsked(`?story=6&seed=${seed}`).seed,
  );
  expect(seeds).toEqual([0, 1964, null, null, null, null, null]);
});

test('the story goes as far as it’s finished, or as far as the address says, and a level that’s tried out goes to the end', () => {
  const finished = [
    '',
    '?finished=6',
    '?finished=10',
    '?finished=six',
    '?finished',
    '?finished=-1',
  ].map((address) => readAsked(address).finished);
  const now = FINISHED_LEVEL;
  expect(finished).toEqual([now, 6, 10, now, now, now]);
  expect(
    ['?story=6', '?story=1', '?story=9&finished=5'].map((one) => readAsked(one).finished),
  ).toEqual([10, 10, 10]);
});
