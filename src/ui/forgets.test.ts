import { readFileSync } from 'node:fs';
import { afterEach, expect, test, vi } from 'vitest';
import { howLongKept } from './forgets.ts';
import { AND_THEN_RENO, FORGETS, forgetsText, HOME_SCREEN } from './levels/words.ts';

afterEach(() => vi.unstubAllGlobals());

const APPLE = 'Apple Computer, Inc.';

test('only Safari’s engine clears a game, and not for whoever opened it from the Home Screen', () => {
  const said = (navigator: object) => {
    vi.stubGlobal('navigator', navigator);
    return forgetsText(howLongKept());
  };
  expect(said({ vendor: 'Google Inc.' })).toEqual([]);
  expect(said({ vendor: '' })).toEqual([]);
  // A Mac has no word for the Home Screen, so nothing's said about it there.
  expect(said({ vendor: APPLE })).toEqual([FORGETS, AND_THEN_RENO]);
  expect(said({ vendor: APPLE, standalone: false })).toEqual([FORGETS, AND_THEN_RENO, HOME_SCREEN]);
  expect(said({ vendor: APPLE, standalone: true })).toEqual([]);
});

test('what’s said about the Home Screen lets nobody expect this game there, and it opens by itself', () => {
  expect(HOME_SCREEN).toContain('it’s a new one, and this one can’t come along');
  // Without this, an icon only leads back into Safari on an iPhone from before 2025.
  expect(readFileSync('index.html', 'utf8')).toContain(
    '<meta name="apple-mobile-web-app-capable" content="yes" />',
  );
});
