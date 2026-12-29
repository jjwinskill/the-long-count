import { expect, test } from 'vitest';
import { PLACES as HEARD } from './audio/recordings.ts';
import { PLACES as SEEN } from './story/art/places/index.ts';

test('every place in a scene has a line for what’s heard there, even if that’s nothing', () => {
  expect(Object.keys(SEEN).filter((place) => !(place in HEARD))).toEqual([]);
});
