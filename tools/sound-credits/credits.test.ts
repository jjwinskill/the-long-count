import { describe, expect, test } from 'vitest';
import { creditsIn, problems } from './credits.ts';
import { hasExtras } from './mp3.ts';

const CC0 = '[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)';
const BY = '[CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)';
const row = ({
  files = '`chip-1`',
  title = '[Clink](https://example.com/clink), number 7',
  author = 'Somebody',
  license = CC0,
  notes = 'Trimmed',
}) => `| ${files} | ${title} | ${author} | ${license} | ${notes} |`;
const page = (...rows: string[]) =>
  ['# Credits', '', '| Recording | Title | Author | License | Changes |', '|---|---|---|---|---|']
    .concat(rows)
    .join('\n');

describe('the credits for the recordings', () => {
  test('are read from the tables on the page', () => {
    const rows = page(
      row({ files: '`card-1` to `card-3`', license: BY }),
      row({ files: '`room-club`, `room-road`' }),
      '| License | What it asks |',
      `| ${CC0} | Nothing |`,
    );
    expect(creditsIn(rows)).toEqual([
      {
        files: ['card-1', 'card-2', 'card-3'],
        title: 'Clink',
        source: 'https://example.com/clink',
        author: 'Somebody',
        license: 'CC BY 3.0',
        licenseLink: 'https://creativecommons.org/licenses/by/3.0/',
        notes: 'Trimmed',
      },
      expect.objectContaining({ files: ['room-club', 'room-road'] }),
    ]);
  });

  test('have to cover every recording, and nothing that isn’t there', () => {
    const rows = page(row({ files: '`card-1` to `card-3`' }), row({}));
    expect(problems(['card-1', 'card-2', 'card-3', 'chip-1'], rows)).toEqual([]);
    expect(problems(['card-1', 'card-2', 'card-3', 'chip-1', 'chip-2'], rows)).toEqual([
      'chip-2 has no credit.',
    ]);
    expect(problems(['card-1', 'card-2', 'chip-1'], rows)).toEqual([
      'card-3 is credited, but there’s no such recording.',
    ]);
  });

  test('have to say who, where from, on what terms, and what was changed', () => {
    const missing = {
      title: 'Clink',
      author: '',
      license: 'CC0',
      notes: '',
    };
    for (const [part, without] of Object.entries(missing)) {
      expect(problems(['chip-1'], page(row({ [part]: without }))), part).toHaveLength(1);
    }
  });

  test('can’t have a license that forbids changing or selling the game', () => {
    const under = (terms: string) => {
      const license = `[Some license](https://creativecommons.org/${terms}/)`;
      return problems(['chip-1'], page(row({ license }))).length === 0;
    };
    const fine = ['publicdomain/zero/1.0', 'licenses/by/2.5', 'licenses/by/3.0', 'licenses/by/4.0'];
    expect(fine.filter((terms) => !under(terms))).toEqual([]);
    const not = ['by-nc/3.0', 'by-nd/4.0', 'by-nc-sa/3.0', 'by-nc-nd/4.0', 'by-sa/4.0'];
    expect(not.filter((terms) => under(`licenses/${terms}`))).toEqual([]);
  });
});

describe('a plain MP3', () => {
  const sound = [0xff, 0xfb, 0x70, 0xc4, ...Array.from({ length: 300 }, () => 0)];
  const letters = (text: string) => [...text].map((letter) => letter.charCodeAt(0));

  test('has nothing in it but sound', () => {
    expect(hasExtras(Uint8Array.from(sound))).toBe(false);
  });

  test('is told from one with a name or a title inside', () => {
    const before = [
      ...letters('ID3'),
      4,
      0,
      0,
      0,
      0,
      0,
      20,
      ...letters('Recorded by Sam'),
      ...sound,
    ];
    const after = [
      ...sound,
      ...letters('TAG'),
      ...letters('Sam’s chips').concat(Array(114).fill(0)),
    ];
    expect(hasExtras(Uint8Array.from(before))).toBe(true);
    expect(hasExtras(Uint8Array.from(after))).toBe(true);
  });
});
