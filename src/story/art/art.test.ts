import { expect, test } from 'vitest';
import { CROWD, type Extra } from './crowd.ts';
import { PEOPLE, type Pose } from './people/index.ts';
import { PLACES } from './places/index.ts';
import type { Place } from './places/place.ts';

test('everybody can be drawn in every pose, with a face where the camera looks for it', () => {
  const wrong: string[] = [];
  const everyone = [
    ...Object.entries(PEOPLE).flatMap(([who, { poses }]) =>
      Object.entries(poses as Record<string, Pose>).map(
        ([pose, { draw }]) => [`${who}, ${pose}`, draw] as const,
      ),
    ),
    ...Object.entries(CROWD),
  ];
  for (const [who, draw] of everyone) {
    const { parts, face } = draw();
    if (parts.some(({ d, at }) => /NaN|undefined/.test(d + (at ?? ''))))
      wrong.push(`${who}: lines`);
    // Between a short person sitting down and a tall one in a hat.
    if (!(face[1] < -640 && face[1] > -1000)) wrong.push(`${who}: face`);
  }
  expect(everyone.length).toBeGreaterThan(25);
  expect(wrong).toEqual([]);
});

test('the crowd is dressed for where it is, and there are tourists everywhere', () => {
  const dressed = (place: Place) => new Set(place.crowd.map(({ who }) => who));
  const suits: Extra[] = ['suit', 'gown'];
  const resort: Extra[] = ['resort', 'casual'];
  for (const place of [PLACES.club, PLACES.reno, PLACES.strip, PLACES.calloways]) {
    expect([place.name, dressed(place).has('tourist')]).toEqual([place.name, true]);
  }
  expect(suits.filter((who) => !dressed(PLACES.strip).has(who))).toEqual([]);
  expect(suits.filter((who) => !dressed(PLACES.calloways).has(who))).toEqual([]);
  expect(resort.filter((who) => !dressed(PLACES.club).has(who))).toEqual([]);
  expect(dressed(PLACES.club).has('suit')).toBe(false);
  expect(dressed(PLACES.reno).has('cowhand')).toBe(true);
});
