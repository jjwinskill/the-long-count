import { readdirSync, readFileSync } from 'node:fs';
import ts from 'typescript';
import { describe, expect, test } from 'vitest';
import { genderedWords, playerProblems } from './player-words.ts';
import { SCENES } from './scenes.ts';

const words = (text: string) => genderedWords(text).map(({ word }) => word);

describe('words that would give the player a gender', () => {
  test('are found however they’re said', () => {
    const said: [line: string, word: string][] = [
      ['Good evening, sir.', 'sir'],
      ['SIR! Put the cards down.', 'sir'],
      ['Sirrr, please.', 'sirrr'],
      ['Evening, miss.', 'miss'],
      ['Miss, you dropped this.', 'miss'],
      ['Can I help you, miss?', 'miss'],
      ['Miss {name}, your table.', 'miss'],
      ['Excuse me, Mr. {name}.', 'mr'],
      ['Listen, son.', 'son'],
      ['Pal’s a good man.', 'man'],
      ['{name}’s one of the guys.', 'guys'],
      ['You’re a real gentleman.', 'gentleman'],
      ['What’s a lady like you doing here?', 'lady'],
      ['Yes, ma’am.', 'ma’am'],
      ['Yes, ma\u2019am.', 'ma’am'],
      ['Atta boy.', 'boy'],
      ['Easy, cowgirl.', 'cowgirl'],
      ['He counts cards.', 'he'],
      ['She’s with me.', 'she’s'],
      ['I’ll break his fingers.', 'his'],
      ['Straighten your tie.', 'tie'],
      ['That’s a lovely dress.', 'dress'],
      ['You need a shave.', 'shave'],
      ['Your wife know you’re here?', 'wife'],
      ['You’re the king of this town.', 'king'],
      ['Some broad with a system.', 'broad'],
      ['Yessir.', 'yessir'],
      ['Lose the mustache, {name}.', 'mustache'],
      ['Your girlfriend know you’re here?', 'girlfriend'],
      ['We ask for a jacket and tie.', 'tie'],
      ['Powder your nose and come back.', 'nose'],
      ['King of the hill, that’s you.', 'king'],
      ['Hey, gorgeous.', 'gorgeous'],
      ['Easy, Mr. Big.', 'mr'],
      ['Excuse me miss the table’s full.', 'miss'],
      ['s\u200bir, this way', 'sir'],
      ['ＳＩＲ', 'sir'],
    ];
    const plain = (word: string) => word.replaceAll('’', "'");
    expect(said.filter(([line, word]) => !words(line).includes(plain(word)))).toEqual([]);
  });

  test('aren’t found where there are none', () => {
    const fine = [
      'Mr. Pruitt would like a word.',
      'Mister Calloway owns the place.',
      'That’s Miss Voss to you.',
      'Don’t miss a card.',
      'You’ll miss the count if you talk.',
      'Miss one card and you start again.',
      'You missed one.',
      'You’re only human, {name}.',
      'A queen and a king make twenty.',
      'Dress for the place, not the weather.',
      'Soon. The other table, then this one.',
      'In broad daylight, with a broad smile.',
      'Keep it to yourself, friend.',
      'Quick, kid. What’s the count?',
      'You drew a king, and you need a queen.',
      'It’s a tie. Nobody pays.',
      'You never miss.',
      'Don’t miss Earl’s lesson.',
      'The brass wants you out, and the pipes hiss.',
      'Shaved dice, and a handsome profit.',
      'Lord knows.',
    ];
    expect(fine.flatMap((line) => words(line).map((word) => `${word}: ${line}`))).toEqual([]);
  });

  test('are fine about somebody else, as long as the line says who', () => {
    const line = 'She counts faster than I do.';
    expect(playerProblems(line)).toHaveLength(1);
    expect(playerProblems(line, 'lorraine')).toEqual([]);
    expect(playerProblems('His hands never stop.', ['earl', 'lorraine'])).toEqual([]);
    expect(playerProblems('A man at the bar is watching.', 'someone')).toEqual([]);
    expect(playerProblems('Man, that’s cold.', 'nobody')).toEqual([]);
    expect(playerProblems('Man, that’s cold.')).toHaveLength(1);
    // Lorraine isn't a "he", so that word is still about the player.
    expect(playerProblems('She knows he’s counting.', 'lorraine')).toHaveLength(1);
    // Whoever a line is about, "miss" and "sir" are said to whoever is listening.
    expect(playerProblems('She likes you, miss.', 'lorraine')).toHaveLength(1);
    expect(playerProblems('You drew a king, sir.', 'nobody')).not.toEqual([]);
    expect(playerProblems('Yes, sir. Right away.', undefined, 'calloway')).toEqual([]);
    expect(playerProblems('Yes, sir. Right away.', undefined, 'lorraine')).toHaveLength(1);
    // Said to be about somebody, with nothing in it that needs it.
    expect(playerProblems('Nice night.', 'lorraine')).toHaveLength(1);
  });
});

test('nothing in the story’s own screens gives the player a gender', () => {
  const found: string[] = [];
  const files = readdirSync('src/story').filter((file) => /(?<!\.test)\.tsx$/.test(file));
  for (const file of files) {
    const source = ts.createSourceFile(
      file,
      readFileSync(`src/story/${file}`, 'utf8'),
      ts.ScriptTarget.Latest,
      true,
    );
    const visit = (node: ts.Node): void => {
      if (ts.isJsxText(node) || ts.isStringLiteralLike(node) || ts.isTemplateLiteralToken(node)) {
        found.push(...words(node.text).map((word) => `${file}: ${word}`));
      }
      ts.forEachChild(node, visit);
    };
    visit(source);
  }
  expect(files).toContain('Title.tsx');
  expect(found).toEqual([]);
});

test('every scene file is checked, without being listed anywhere', () => {
  const files = readdirSync('src/story/scenes').map((file) => file.replace(/\.ts$/, ''));
  expect(files).toContain('opening');
  expect([...SCENES.keys()].sort()).toEqual(files.sort());
});
