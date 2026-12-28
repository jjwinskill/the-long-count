import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { RECORDINGS } from './recordings.ts';

const fileOf = (name: string) => `public/sounds/${name}.mp3`;

describe('the list of recordings', () => {
  // It doesn't mind a recording that's no longer on the list, so that taking one out is one line.
  test('has nothing on it that isn’t there, and nothing twice', () => {
    const names = RECORDINGS.map(({ file }) => file);
    expect(names.filter((name) => !existsSync(fileOf(name)))).toEqual([]);
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  test('has no room that goes around for longer than it lasts', () => {
    const short = RECORDINGS.flatMap((recording) => {
      if (!('loop' in recording)) return [];
      // It starts a tenth of a second in, and there has to be something after the join too.
      const spare = lengthOf(recording.file) - recording.loop;
      return spare > 0.2 && spare < 1.5 ? [] : [`${recording.file} has ${spare.toFixed(2)} s over`];
    });
    expect(short).toEqual([]);
  });

  test('is a few megabytes in all, with small sounds that are really small', () => {
    const size = (all: typeof RECORDINGS) =>
      all.reduce((sum, { file }) => sum + statSync(fileOf(file)).size, 0);
    expect(size(RECORDINGS)).toBeLessThan(6_000_000);
    expect(size(RECORDINGS.filter((one) => 'plays' in one))).toBeLessThan(500_000);
  });
});

/** In seconds. Every part of an MP3 is as long as the next here, so the first one gives the rate. */
function lengthOf(name: string): number {
  const file = readFileSync(fileOf(name));
  const RATES = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320];
  const thousandBits = RATES[file[2]! >> 4]!;
  return (file.length * 8) / (thousandBits * 1000);
}
