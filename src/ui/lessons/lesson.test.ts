import { describe, expect, test } from 'vitest';
import { LESSONS } from './lessons.ts';
import type { LessonScript } from './script.ts';
import { TRIED } from './teaching.ts';
import { Student } from './testing/student.ts';

const all = [...LESSONS];

/** What the page would show. */
const seen = (student: Student) => ({ view: student.view, table: student.table });

const SHORT: LessonScript = {
  title: 'A test',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 6', dealer: '6 10', next: 'K' },
      say: 'What now?',
      ask: 'play',
      right: 'stand',
      wrong: 'Not that.',
      then: 'There you go.',
      source: null,
    },
    { part: 'show', say: 'Read this.', source: null, cardValues: true },
    {
      part: 'show',
      deal: { hand: '10 8', dealer: '6 J', plays: ['stand'], holds: true },
      say: 'Hand me a card.',
      ask: 'pick',
      all: true,
      picks: [
        { name: 'Five', card: '5', next: '5', say: 'I win.' },
        { name: 'King', card: 'K', next: 'K', say: 'You win.' },
      ],
      source: null,
    },
    {
      part: 'try',
      deal: { hand: '3 10', dealer: 'K 8', plays: ['stand'] },
      say: 'Call each card.',
      ask: 'each card',
      wrong: { plus: 'It’s low.', zero: 'It’s in the middle.', minus: 'It’s high.' },
      then: 'That’s all.',
      source: null,
    },
    {
      part: 'try',
      deal: { hand: '10 9', dealer: 'A 7' },
      say: 'Insurance?',
      ask: 'play',
      right: 'no insurance',
      wrong: 'Never.',
      then: 'Good.',
      source: null,
    },
    {
      part: 'try',
      say: 'Up or down?',
      ask: 'pick',
      picks: [
        { name: 'Up', right: true, say: 'Up it is.' },
        { name: 'Down', say: 'The other way.' },
      ],
      source: null,
    },
  ],
};

describe('coming back in the middle of a lesson', () => {
  test('finds the same words, buttons and cards at every step of every lesson', () => {
    let steps = 0;
    for (const [name, script] of [...all, ['a test', SHORT] as const]) {
      for (let step = 1; step < script.steps.length; step++) {
        const stayed = new Student(script).goTo(step);
        const back = new Student(script, stayed.kept.at(-1));
        back.look();
        expect(seen(back), `${name}, step ${step + 1}`).toEqual(seen(stayed));
        steps += 1;
      }
    }
    expect(steps).toBeGreaterThan(20);
  });

  test('starts over with a bookmark that makes no sense', () => {
    for (const from of [null, -1, 1.5, SHORT.steps.length, '2', { step: 2 }]) {
      expect(new Student(SHORT, from).view.at).toBe(0);
    }
    expect(new Student(SHORT, 1).view.at).toBe(1);
  });
});

test('nothing can be pressed before the cards have landed, and nothing twice', () => {
  const student = new Student(SHORT);
  const { lesson, stage } = student;
  const { view } = student;
  expect(view.ready).toBe(false);
  lesson.play('stand');
  lesson.next();
  expect(student.view).toEqual(view);
  student.look();
  expect(student.view.ready).toBe(true);
  // Not what's asked for.
  lesson.pick(0);
  lesson.insure(false);
  lesson.call(1);
  lesson.next();
  expect(student.view.words).toBe('What now?');
  lesson.play('stand');
  const { length } = stage.given;
  lesson.play('stand');
  lesson.next();
  expect([stage.given.length, student.view.at]).toEqual([length, 0]);
});

test('somebody who can’t wait sees the rest of the cards at once', () => {
  const student = new Student(SHORT);
  student.lesson.hurry();
  expect(student.view.ready).toBe(true);
  expect(student.table).toHaveLength(2);
});

test('a wrong play costs nothing: it says why, that button is off, and the hand is still there', () => {
  const student = new Student(SHORT);
  student.look();
  const { table } = student;
  student.lesson.play('hit');
  expect(student.view).toMatchObject({ words: 'Not that.', sign: 'wrong', at: 0, ready: true });
  expect(student.view.keys).toMatchObject({ whyNot: { hit: TRIED, stand: null, double: null } });
  // And a pair is what it takes to split.
  expect(student.view.keys).toMatchObject({ whyNot: { split: 'Only a pair can be split.' } });
  expect(student.table).toEqual(table);
  student.lesson.play('split');
  expect(student.view.words).toBe('Not that.');
  student.lesson.play('stand');
  // How it ends is only said once it has.
  expect(student.view).toMatchObject({ words: 'What now?', sign: null, ready: false });
  student.look();
  expect(student.view).toMatchObject({ words: 'There you go.', sign: 'right' });
  expect(student.view.keys).toEqual({ type: 'next', name: 'Next' });
  expect(student.table.join(' ')).toMatch(/Dealer: .*Bust/);
});

test('insurance has buttons of its own, and taking it is wrong', () => {
  const student = new Student(SHORT, 4);
  student.look();
  expect(student.view.keys).toEqual({ type: 'insurance', whyNot: null });
  student.lesson.play('stand');
  expect(student.view.words).toBe('Insurance?');
  student.lesson.insure(true);
  expect(student.view).toMatchObject({ words: 'Never.', keys: { whyNot: TRIED } });
  student.lesson.insure(false);
  student.look();
  expect(student.view.words).toBe('Good.');
  expect(student.table.join(' ')).toContain('19 Win');
});

test('picks that all have to be tried go on from the same hand, in any order', () => {
  for (const [first, second] of [
    [0, 1],
    [1, 0],
  ] as const) {
    const student = new Student(SHORT, 2);
    student.look();
    expect(student.table.join(' ')).toContain('Dealer: 6 of');
    const ends = [
      { says: 'I win.', dealer: /21/, player: /Lose/ },
      { says: 'You win.', dealer: /26 Bust/, player: /Win/ },
    ];
    for (const [turn, pick] of [first, second].entries()) {
      student.lesson.pick(pick);
      student.look();
      const { says, dealer, player } = ends[pick]!;
      const [house, own] = [/^Dealer/, /^Seat/].map((who) =>
        student.table.find((l) => who.test(l)),
      );
      expect(house).toMatch(dealer);
      expect(own).toMatch(player);
      expect(student.view.words).toBe(turn === 0 ? `${says} Now try the other one.` : says);
      expect(student.view.sign).toBeNull();
      expect(student.view.keys.type).toBe(turn === 0 ? 'pick' : 'next');
      // The same one again does nothing.
      const { view } = student;
      student.lesson.pick(pick);
      expect(student.view).toEqual(view);
    }
  }
});

test('one right pick: the others say why not, and only the right one goes on', () => {
  const student = new Student(SHORT, 5);
  student.look();
  student.lesson.pick(1);
  expect(student.view).toMatchObject({ words: 'The other way.', sign: 'wrong' });
  expect(student.view.keys).toMatchObject({ picks: [{ whyNot: null }, { whyNot: TRIED }] });
  student.lesson.pick(7);
  student.lesson.pick(0);
  expect(student.view).toMatchObject({ words: 'Up it is.', sign: 'right' });
  expect(student.view.keys).toEqual({ type: 'next', name: 'Got it' });
  student.lesson.next();
  expect(student.done).toBe(1);
});

test('calling cards asks about each one that can be seen, and waits for the right answer', () => {
  const student = new Student(SHORT, 3);
  const asked: string[] = [];
  const said: string[] = [];
  for (const [value, wrong] of [
    [1, 0],
    [-1, 1],
    [-1, 0],
    [0, -1],
  ] as const) {
    student.look();
    asked.push(student.lastCard.rank);
    expect(student.view.keys).toEqual({ type: 'value', tried: [] });
    student.lesson.call(wrong);
    said.push(student.view.words);
    expect(student.view.keys).toEqual({ type: 'value', tried: [wrong] });
    student.lesson.call(value);
    expect(student.view).toMatchObject({ sign: 'right', ready: false, words: 'Call each card.' });
  }
  // The dealer's second card is face down until the end, so it's the last one.
  expect(asked).toEqual(['3', 'K', '10', '8']);
  expect(said).toEqual(['It’s low.', 'It’s high.', 'It’s high.', 'It’s in the middle.']);
  student.look();
  expect(student.view).toMatchObject({ words: 'That’s all.', keys: { type: 'next' } });
});

test('card values are on the table only in the steps that ask for them', () => {
  const values = SHORT.steps.map((_, step) => new Student(SHORT, step).view.cardValues);
  expect(values).toEqual([false, true, false, false, false, false]);
});

test('it says where it is, and who’s talking', () => {
  const student = new Student({ ...SHORT, who: 'lorraine' }).goTo(1);
  expect(student.view).toMatchObject({
    title: 'A test',
    part: 'show',
    at: 1,
    of: 6,
    who: 'lorraine',
  });
  expect(student.kept).toEqual([1]);
  expect(new Student(SHORT).view.who).toBe('earl');
});
