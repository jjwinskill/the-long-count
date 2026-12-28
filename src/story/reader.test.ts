import { expect, test } from 'vitest';
import { readScene } from './read.ts';
import { answer, look, next, resume, start, type Bookmark } from './reader.ts';
import { SCENES } from './scenes.ts';

const scene = readScene('small', {
  title: 'A small scene',
  panels: [
    {
      place: 'kitchen',
      steps: [
        { say: 'One.' },
        {
          replies: [
            { say: 'A', then: [{ say: 'A one.' }, { say: 'A two.' }] },
            { say: 'B', then: [{ say: 'B one.' }] },
          ],
        },
        { say: 'Two.' },
      ],
    },
    { place: 'alley', steps: [{ say: 'Three.' }] },
  ],
});

/** Reads a scene to its end, giving this reply to every question. Stops if it never ends. */
function readThrough(book: typeof scene, reply: number) {
  const lines: { say: string; afterReply: boolean }[] = [];
  let now: Bookmark | null = start(book);
  while (now && lines.length < 1000) {
    const moment = look(book, now);
    if (moment.replies) now = answer(book, now, Math.min(reply, moment.replies.length - 1));
    const { line } = look(book, now);
    lines.push({ say: line!.say, afterReply: now.after !== undefined });
    now = next(book, now);
  }
  return lines;
}

test('a scene is read line by line, through the lines after a reply, to its end', () => {
  const said = (reply: number) => readThrough(scene, reply).map(({ say }) => say);
  expect(said(0)).toEqual(['One.', 'A one.', 'A two.', 'Two.', 'Three.']);
  expect(said(1)).toEqual(['One.', 'B one.', 'Two.', 'Three.']);
});

test('in every scene, whatever is answered, everything but the lines right after it is the same', () => {
  expect(SCENES.size).toBeGreaterThan(0);
  for (const book of SCENES.values()) {
    const [first, ...others] = [0, 1, 2].map((reply) =>
      readThrough(book, reply)
        .filter(({ afterReply }) => !afterReply)
        .map(({ say }) => say),
    );
    for (const other of others) expect(other).toEqual(first);
  }
});

test('a question waits for an answer, and only for one it has', () => {
  const question = { scene: 'small', panel: 0, step: 1 };
  expect(next(scene, question)).toEqual(question);
  expect(answer(scene, question, 7)).toEqual(question);
  expect(answer(scene, start(scene), 0)).toEqual(start(scene));
  // The line that asked it stays up.
  expect(look(scene, question).line).toEqual({ say: 'One.' });
});

test('a bookmark kept as text picks up at the same line, from every line there is', () => {
  let checked = 0;
  for (const book of SCENES.values()) {
    for (const reply of [0, 1, 2]) {
      let now: Bookmark | null = start(book);
      for (let step = 0; now && step < 1000; step++) {
        expect(resume(book, JSON.parse(JSON.stringify(now)))).toEqual(now);
        checked += 1;
        const moment = look(book, now);
        now = moment.replies
          ? answer(book, now, Math.min(reply, moment.replies.length - 1))
          : next(book, now);
      }
      expect(now).toBeNull();
    }
  }
  expect(checked).toBeGreaterThan(20);
});

test('a damaged bookmark goes back only as far as it has to', () => {
  const beginning = start(scene);
  const damaged: [unknown, Bookmark][] = [
    [null, beginning],
    ['nonsense', beginning],
    [{}, beginning],
    [{ scene: 'another', panel: 1, step: 0 }, beginning],
    [{ scene: 'small', panel: 9, step: 0 }, beginning],
    [{ scene: 'small', panel: '1', step: 0 }, beginning],
    [
      { scene: 'small', panel: 1, step: 4 },
      { scene: 'small', panel: 1, step: 0 },
    ],
    [
      { scene: 'small', panel: 0, step: 1, after: { reply: 5, line: 0 } },
      { scene: 'small', panel: 0, step: 1 },
    ],
    [
      { scene: 'small', panel: 0, step: 1, after: { reply: 1, line: 1 } },
      { scene: 'small', panel: 0, step: 1 },
    ],
    [
      { scene: 'small', panel: 0, step: 0, after: { reply: 0, line: 0 } },
      { scene: 'small', panel: 0, step: 0 },
    ],
  ];
  for (const [kept, back] of damaged) expect(resume(scene, kept)).toEqual(back);
});
