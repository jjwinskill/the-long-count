import { globSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';
import { playerProblems } from './story/player-words.ts';
import type { About } from './story/script.ts';

/**
 * The player is never given a gender. Scenes have a check of their own, which knows who's talking.
 * This one is for everything else, and it doesn't wait for anybody to hand it a text: it reads every
 * piece of text there is in the code, in every file, including the ones that aren't written yet.
 */

/**
 * The only ones that may have a word like "he" in them, letter for letter, and who that is. A new one
 * has to be added here, and one that's gone has to be taken out.
 */
const ABOUT_SOMEBODY_ELSE: readonly (readonly [file: string, text: string, about: About])[] = [
  ['src/ui/game/pit-words.ts', '{boss} goes back to his coffee.', 'gus'],
  ['src/ui/game/pit-words.ts', '{boss} hangs up. He’s staying, though.', 'gus'],
  ['src/ui/game/pit-words.ts', '{boss} looks up from his notes.', 'pruitt'],
  ['src/ui/game/pit-words.ts', '{boss} reads out his notes. Small bets won’t help now.', 'pruitt'],
  [
    'src/ui/game/pit-words.ts',
    'Gus hangs up. “You’ve got a good head,” he says. “Take it home.”',
    'gus',
  ],
  [
    'src/ui/game/pit-words.ts',
    'Dub hangs up, holds the door for you himself, and stops smiling.',
    'dub',
  ],
  [
    'src/ui/game/pit-words.ts',
    'Mr. Pruitt hangs up. “Your evening here is over,” he says, and closes his notebook.',
    'pruitt',
  ],
  ['src/ui/game/pit-words.ts', 'You won for a long time, and he had seen enough.', 'gus'],
  ['src/ui/levels/words.ts', '. You owe him ', 'earl'],
  ...[
    'No, that’s four times your last bet. He looks up at more than twice.',
    'He’s on the phone, so small bets don’t help, and next you’re thrown out. Tip the dealer.',
    'He hung up, because the dealer spoke up for you. Each tip does less than the last.',
    'He’s calling again. Order a drink, because counters don’t.',
  ].map((text) => ['src/ui/lessons/scripts/gus.ts', text, 'gus'] as const),
  [
    'src/ui/lessons/scripts/sit-or-walk.ts',
    'It cost you nothing, and he hung up. But those cards still count.',
    'gus',
  ],
];

/** Files that are about these words, or that say who's in a picture. Scenes are checked by `read.ts`. */
const CHECKED_ELSEWHERE = /^src\/story\/(?:player-words\.ts|scenes\/|art\/)/;
const FOR_TESTS = /\.test\.tsx?$|\/testing\//;

const FILES = globSync(['index.html', 'src/**/*.{ts,tsx,css}'])
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => !FOR_TESTS.test(file) && !CHECKED_ELSEWHERE.test(file))
  .sort();

/** Every piece of text in a file. What's put together from several is read piece by piece. */
function textsIn(file: string, source: string): string[] {
  if (file.endsWith('.html')) return source.split(/<[^>]*>/);
  if (file.endsWith('.css')) {
    return [...source.matchAll(/content:\s*(['"])(.*?)\1/g)].map(([, , text]) => text!);
  }
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const texts: string[] = [];
  const read = (node: ts.Node): void => {
    if (
      ts.isStringLiteralLike(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddleOrTemplateTail(node) ||
      ts.isJsxText(node)
    ) {
      texts.push(node.text);
    }
    ts.forEachChild(node, read);
  };
  read(ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind));
  return texts;
}

describe('every word outside the scenes', () => {
  test('leaves open whether the player is a man or a woman', () => {
    const problems = FILES.flatMap((file) =>
      textsIn(file, readFileSync(file, 'utf8')).flatMap((text) => {
        const about = ABOUT_SOMEBODY_ELSE.find(([where, what]) => where === file && what === text);
        return playerProblems(text, about?.[2]).map((problem) => `${file}: “${text}” ${problem}`);
      }),
    );
    expect(problems).toEqual([]);
  });

  test('is read in every folder that has words in it, and each exception is still there', () => {
    const texts = new Map(FILES.map((file) => [file, textsIn(file, readFileSync(file, 'utf8'))]));
    const count = (folder: string) =>
      [...texts].filter(([file]) => file.startsWith(folder)).flatMap(([, all]) => all).length;
    for (const folder of [
      'src/ui/lessons',
      'src/ui/levels',
      'src/ui/game',
      'src/table',
      'src/story',
    ]) {
      expect(count(folder), folder).toBeGreaterThan(50);
    }
    const gone = ABOUT_SOMEBODY_ELSE.filter(([file, text]) => !texts.get(file)?.includes(text));
    expect(gone).toEqual([]);
  });

  test('is found wherever it can be written', () => {
    const page = [
      'const a = "one";',
      'const b = `two ${a} three ${a} four`;',
      'const c = { five: ["six"] };',
      'const d = <p title="seven">eight <b>{a}nine</b></p>;',
      '// not ten',
    ].join('\n');
    const words = textsIn('a.tsx', page)
      .map((text) => text.trim())
      .filter(Boolean);
    expect(words).toEqual(['one', 'two', 'three', 'four', 'six', 'seven', 'eight', 'nine']);
    expect(textsIn('a.css', ".a::before {\n  content: 'one' / '';\n}")).toEqual(['one']);
    expect(textsIn('a.html', '<p>one</p>').filter(Boolean)).toEqual(['one']);
  });
});
