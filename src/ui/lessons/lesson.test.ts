import { describe, expect, test } from 'vitest';
import { LEVERS } from '../../heat/heat.ts';
import { findLevel } from '../../progress/levels.ts';
import { cardText } from '../../table/describe.ts';
import { CHATTER } from '../game/pit-words.ts';
import { typedAnswer } from '../game/wording.ts';
import { NOT_THIS_ONE } from './lesson.ts';
import { LESSONS } from './lessons.ts';
import { tableFor } from './table-for.ts';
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

/** Two hands from one deck, a shuffle and two bets. */
const COUNTED: LessonScript = {
  title: 'Counted',
  kitchen: 'dollars',
  steps: [
    {
      part: 'why',
      deal: { other: 'K 8', hand: '10 9', dealer: '6 5', plays: ['stand'], next: '4 2' },
      say: 'What’s the count?',
      ask: 'count',
      wrong: 'Look again.',
      then: 'That’s it.',
      source: null,
    },
    {
      part: 'show',
      deal: { sameDeck: true, hand: 'Q 8', dealer: '9 6', next: '7' },
      say: 'And now?',
      ask: 'play',
      right: 'stand',
      wrong: 'No.',
      then: 'Yes.',
      source: null,
    },
    { part: 'show', say: 'Like this.', betTable: true, source: null },
    {
      part: 'try',
      say: 'Bet.',
      ask: 'bet',
      low: 'Too little.',
      high: 'Too much.',
      then: 'Good bet.',
      source: null,
    },
    {
      part: 'try',
      say: 'Bet less.',
      ask: 'bet',
      count: -4,
      high: 'Less.',
      then: 'Good.',
      source: null,
    },
    {
      part: 'try',
      shuffles: true,
      say: 'After the shuffle?',
      ask: 'count',
      wrong: 'Start over.',
      then: 'Right.',
      source: null,
    },
  ],
};

describe('coming back in the middle of a lesson', () => {
  test('finds the same words, buttons and cards at every step of every lesson', () => {
    let steps = 0;
    for (const [name, script] of [...all, ['a test', SHORT], ['counted', COUNTED]] as const) {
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
  const whyNot = { take: null, decline: null };
  expect(student.view.keys).toEqual({ type: 'insurance', whyNot });
  student.lesson.play('stand');
  expect(student.view.words).toBe('Insurance?');
  student.lesson.insure(true);
  expect(student.view).toMatchObject({
    words: 'Never.',
    keys: { whyNot: { ...whyNot, take: TRIED } },
  });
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
    // Nothing else on the table says which one it is.
    const card = `The ${cardText(student.lastCard)}`;
    expect(student.view.keys).toEqual({ type: 'value', card, tried: [] });
    student.lesson.call(wrong);
    said.push(student.view.words);
    expect(student.view.keys).toEqual({ type: 'value', card, tried: [wrong] });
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

describe('a step that asks for the count', () => {
  test('wants what the cards come to, and after a wrong answer every card says what it counts', () => {
    const student = new Student(COUNTED, null, 5);
    student.lesson.count(2);
    // Not before they've all landed.
    expect(student.view).toMatchObject({ words: 'What’s the count?', ready: false });
    student.look();
    expect(student.view.keys).toEqual({
      type: 'count',
      question: 'running count',
      strip: { low: -20, high: 20, step: 1 },
    });
    // Nothing says what it is.
    expect(student.view).toMatchObject({ cardValues: false, running: null });
    for (const wrong of [0, -2, 3]) {
      student.lesson.count(wrong);
      expect(student.view).toMatchObject({ words: 'Look again.', sign: 'wrong', cardValues: true });
      expect(student.view.keys.type).toBe('count');
    }
    student.lesson.count(2);
    expect(student.view).toMatchObject({ words: 'That’s it.', sign: 'right' });
    expect(student.view.keys).toEqual({ type: 'next', name: 'Next' });
    student.lesson.count(0);
    expect(student.view.words).toBe('That’s it.');
    student.lesson.next();
    expect(student.view.cardValues).toBe(false);
  });

  test('goes on with the next hand from the same deck, and starts over after a shuffle', () => {
    const student = new Student(COUNTED, null, 5).goTo(1);
    expect(student.table).toHaveLength(2);
    expect(student.lesson.running).toBe(1);
    student.goTo(3);
    // Another low card, and one that counts nothing.
    expect(student.lesson.running).toBe(2);
    student.goTo(5);
    expect([student.lesson.running, student.table]).toEqual([0, []]);
    student.lesson.count(2);
    expect(student.view.words).toBe('Start over.');
    student.lesson.count(0);
    expect(student.view.words).toBe('Right.');
  });
});

describe('a step that asks for a bet', () => {
  test('goes by the level’s own bet table at the count that’s shown, with chips on a clear table', () => {
    const student = new Student(COUNTED, null, 5).goTo(3);
    expect(student.table).toEqual([]);
    expect(student.view).toMatchObject({ running: 2, bets: null });
    expect(student.view.keys).toEqual({ type: 'bet', bet: 0, most: expect.any(Number) as number });
    const { lesson } = student;
    // Nothing's down yet.
    lesson.bet();
    expect(student.view.words).toBe('Bet.');
    const tries = [
      [1, 'Too little.'],
      [2, 'Too little.'],
      [4, 'Too much.'],
      [3, 'Good bet.'],
    ] as const;
    for (const [chips, words] of tries) {
      lesson.clearBet();
      for (let chip = 0; chip < chips; chip++) lesson.addChip(500);
      expect(student.view.keys).toMatchObject({ bet: chips * 500 });
      lesson.bet();
      expect(student.view).toMatchObject({ words, sign: chips === 3 ? 'right' : 'wrong' });
    }
    expect(student.table).toEqual(['Seat 3: bet $15']);
    // Once it's right, it stays.
    lesson.clearBet();
    lesson.addChip(500);
    expect(student.table).toEqual(['Seat 3: bet $15']);
  });

  test('can have a count of its own, takes the last bet back, and the first chip is enough for one', () => {
    const student = new Student(COUNTED, null, 5).goTo(4);
    expect(student.view).toMatchObject({ running: -4, keys: { bet: 0 } });
    expect(student.table).toEqual([]);
    student.lesson.addChip(2_500);
    student.lesson.bet();
    expect(student.view.words).toBe('Less.');
    student.lesson.clearBet();
    student.lesson.addChip(100);
    expect(student.view.keys).toMatchObject({ bet: 500 });
    // And never more than there is.
    for (let chip = 0; chip < 9; chip++) student.lesson.addChip(10_000);
    const { keys } = student.view;
    expect(keys.type === 'bet' && keys.bet === keys.most).toBe(true);
    student.lesson.clearBet();
    student.lesson.addChip(100);
    student.lesson.bet();
    expect(student.view).toMatchObject({ words: 'Good.', sign: 'right' });
  });

  test('comes after the table that says what’s right, which is only there in its own step', () => {
    const tables = COUNTED.steps.map((_, step) => new Student(COUNTED, step, 5).view.bets?.length);
    expect(tables).toEqual([undefined, undefined, 4, undefined, undefined, undefined]);
  });
});

/** Everything from level 6 on: decks to look at, the true count, and bets that go by it. */
const DIVIDED: LessonScript = {
  title: 'Divided',
  motel: true,
  steps: [
    {
      part: 'why',
      deal: { hand: '6 5', dealer: '6 4', plays: ['double'], next: '9 9' },
      say: 'What’s the count?',
      ask: 'count',
      wrong: 'No.',
      then: 'Yes.',
      source: null,
    },
    { part: 'show', decks: 2, count: -4, shares: true, say: 'Share it out.', source: null },
    {
      part: 'try',
      decks: 2,
      count: -5,
      say: 'And the true count?',
      ask: 'true count',
      wrong: 'Divide it.',
      then: 'That’s it.',
      source: null,
    },
    {
      part: 'try',
      decks: 1,
      say: 'Bet.',
      ask: 'bet',
      low: 'More.',
      high: 'Less.',
      then: 'Good.',
      source: null,
    },
    {
      part: 'try',
      say: 'Bet again.',
      ask: 'bet',
      count: 7,
      high: 'Less.',
      then: 'Fine.',
      source: null,
    },
  ],
};

describe('a step with decks to look at', () => {
  test('says how many are left and what the count is, and writes a share on each only when it’s asked to', () => {
    const at = (step: number) => new Student(DIVIDED, null, 6).goTo(step).view;
    expect(at(0)).toMatchObject({ decks: null, running: null });
    expect(at(1)).toMatchObject({ decks: { left: 2, share: -2 }, running: -4 });
    expect(at(2)).toMatchObject({ decks: { left: 2, share: null }, running: -5 });
    // The cards on the table come to 4, and nothing else was said.
    expect(at(3)).toMatchObject({ decks: { left: 1, share: null }, running: 4 });
    expect(at(4)).toMatchObject({ decks: null, running: 7 });
  });

  test('never says the count of cards that are still on their way', () => {
    const [first] = DIVIDED.steps;
    const dealt = { ...DIVIDED, steps: [{ ...first!, decks: 2, count: 4 }] } as LessonScript;
    const student = new Student(dealt, null, 6);
    expect(student.view).toMatchObject({ ready: false, running: null, decks: { left: 2 } });
    student.look();
    expect(student.view).toMatchObject({ ready: true, running: 4 });
  });

  test('that asks for the true count wants it rounded down, and no card has anything to do with it', () => {
    const student = new Student(DIVIDED, null, 6).goTo(2);
    expect(student.view.keys).toEqual({
      type: 'count',
      question: 'true count',
      strip: { low: -78, high: 78, step: 1 },
    });
    for (const wrong of [-5, -2, 3]) {
      student.lesson.count(wrong);
      expect(student.view).toMatchObject({ words: 'Divide it.', sign: 'wrong', cardValues: false });
    }
    student.lesson.count(-3);
    expect(student.view).toMatchObject({ words: 'That’s it.', sign: 'right' });
    expect(student.view.keys).toEqual({ type: 'next', name: 'Next' });
  });

  test('that asks for a bet goes by the count divided by those, or by what’s left at the table', () => {
    const bet = (step: number, dollars: number) => {
      const student = new Student(DIVIDED, null, 6).goTo(step);
      for (let chips = 0; chips < dollars; chips += 25) student.lesson.addChip(2_500);
      student.lesson.bet();
      return student.view.words;
    };
    // 4 with one deck left is a true 4. With the two at this table it would be 2.
    expect([bet(3, 50), bet(3, 200), bet(3, 225)]).toEqual(['More.', 'Good.', 'Less.']);
    // 7 with the two decks that are nearly all still here is 3.
    expect([bet(4, 100), bet(4, 200)]).toEqual(['Fine.', 'Less.']);
  });

  test('comes back with the right bet down when the page was closed after it', () => {
    expect(new Student(DIVIDED, 4, 6).lesson.table.seats[2]!.hands).toEqual([]);
    const { lesson } = new Student(
      { ...DIVIDED, steps: [...DIVIDED.steps.slice(0, 4), SAYS] },
      4,
      6,
    );
    expect(lesson.table.seats[2]!.hands[0]!.bet).toBe(20_000);
  });
});
const SAYS = { part: 'try', say: 'That’s all.', source: null } as const;

test('Lorraine teaches in her motel room, for the level’s own bets and by its own rules', () => {
  const level = findLevel(6);
  const { rules, smallestBet, betTable } = level;
  expect(tableFor({ motel: true }, level)).toEqual({
    place: 'motel',
    money: 'dollars',
    rules,
    smallestBet,
    betTable,
  });
});

test('Earl teaches at his own table, for matchsticks or for the level’s stakes', () => {
  const level = findLevel(5);
  expect(tableFor({}, level)).toEqual({
    rules: level.rules,
    smallestBet: 500,
    betTable: level.betTable,
    money: 'dollars',
    place: 'club',
  });
  expect(tableFor({ kitchen: 'dollars' }, level)).toMatchObject({
    place: 'kitchen',
    money: 'dollars',
    smallestBet: 500,
    betTable: level.betTable,
  });
  expect(tableFor({ kitchen: 'matchsticks' }, level)).toMatchObject({
    place: 'kitchen',
    money: 'matchsticks',
    smallestBet: findLevel(2).smallestBet,
  });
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

describe('judging the decks left', () => {
  const at = (name: string, step: number) => {
    const student = new Student(LESSONS.get(name)!, step - 1);
    student.look();
    return student;
  };
  const HALVES = [0, 0.5, 1, 1.5, 2];
  /** Every answer on the strip that a step takes, with so many cards in the tray. */
  const taken = (name: string, step: number) =>
    HALVES.filter((answer) => {
      const student = at(name, step);
      student.lesson.count(answer);
      return student.view.sign === 'right';
    });

  test('takes whole decks at first, then half decks, and never anything finer', () => {
    const asked = ['the-tray', 'half-decks'].flatMap((name) =>
      LESSONS.get(name)!.steps.flatMap((step, place) =>
        step.ask === 'decks left'
          ? [{ name, marks: step.marks, cards: step.after!.cards, takes: taken(name, place + 1) }]
          : [],
      ),
    );
    expect(asked).toEqual([
      // 12 of 104 cards: two decks left, or one and a half if somebody looks that closely already.
      { name: 'the-tray', marks: 'whole', cards: 12, takes: [1.5, 2] },
      { name: 'the-tray', marks: 'whole', cards: 57, takes: [1] },
      // And then only the nearest half.
      { name: 'half-decks', marks: 'half', cards: 29, takes: [1.5] },
    ]);
    // There's no way to give anything finer: not on the strip, and not by typing it.
    const { keys } = at('half-decks', 3).view;
    expect(keys).toMatchObject({ type: 'count', question: 'decks left', strip: { step: 0.5 } });
    const strip = keys.type === 'count' ? keys.strip : null;
    expect(['1.25', '1¼', '0.75', '1.5', '1½'].map((text) => typedAnswer(text, strip!))).toEqual([
      null,
      null,
      null,
      1.5,
      1.5,
    ]);
  });

  test('goes by what’s really in the tray, and so does a true count that comes from it', () => {
    for (const name of ['the-tray', 'half-decks', 'by-heart']) {
      for (const [place, step] of LESSONS.get(name)!.steps.entries()) {
        if (step.ask !== 'decks left' && step.ask !== 'true count') continue;
        const student = at(name, place + 1);
        const { shoe, next, discards } = student.lesson.table;
        // What's seen is what's there, to the card.
        expect([name, place, student.shown.discards]).toEqual([name, place, discards]);
        expect(shoe.length - next).toBe(104 - discards);
        // Nobody has to guess between two readings: it's near a whole deck, or near a half.
        const marks = step.ask === 'decks left' && step.marks === 'whole' ? 1 : 2;
        const left = (marks * (104 - discards)) / 52;
        expect(Math.abs(left - Math.round(left))).toBeLessThan(1 / 4);
        student.answer();
        expect([name, place, student.view.sign]).toEqual([name, place, 'right']);
      }
    }
  });

  test('takes only the exact true count from then on, with the tray to divide by', () => {
    const right = [-4, -3, -2, -1, 0].filter((answer) => {
      const student = at('by-heart', 1);
      student.lesson.count(answer);
      return student.view.sign === 'right';
    });
    expect(right).toEqual([-2]);
  });

  test('has marks beside the tray only while they’re explained, and never when it’s asked for', () => {
    for (const name of ['the-tray', 'half-decks']) {
      for (const [place, step] of LESSONS.get(name)!.steps.entries()) {
        const { trayMarks } = at(name, place + 1).view;
        const isHard = step.ask === 'decks left' || step.ask === 'true count';
        expect([name, place, trayMarks === null]).toEqual([name, place, isHard]);
      }
    }
  });
});

describe('a hand that goes by the count', () => {
  test('has its true count beside it, which stays while the rest of the hand is played', () => {
    const student = new Student(LESSONS.get('sixteen-fifteen')!, 1);
    // Ahead of the cards it would give away what's coming.
    expect(student.view.trueCount).toBeNull();
    student.look();
    expect([student.view.trueCount, student.running]).toEqual([-1, -1]);
    student.answer();
    student.look();
    // A 4 and the dealer's 8 have come since.
    expect([student.view.trueCount, student.running]).toEqual([-1, 0]);
  });

  test('can be insured where that’s right, and then turning it down is wrong', () => {
    const student = new Student(LESSONS.get('insurance-now')!);
    student.look();
    student.lesson.insure(false);
    expect(student.view).toMatchObject({
      sign: 'wrong',
      keys: { type: 'insurance', whyNot: { take: null, decline: TRIED } },
    });
    student.lesson.insure(true);
    student.look();
    expect(student.view).toMatchObject({ sign: 'right', keys: { type: 'next' } });
  });

  test('is at the count that’s said, in every one of these lessons', () => {
    for (const name of ['insurance-now', 'sixteen-fifteen', 'twelve']) {
      for (const [place, step] of LESSONS.get(name)!.steps.entries()) {
        if (!step.trueCount) continue;
        const student = new Student(LESSONS.get(name)!, place);
        student.look();
        const { table, running } = student.lesson;
        // One deck left, as near as can be, so both counts are the same.
        expect([name, place, Math.round((table.shoe.length - table.next) / 26)]).toEqual([
          name,
          place,
          2,
        ]);
        expect([name, place, student.view.trueCount]).toEqual([name, place, running]);
      }
    }
  });
});

describe('the pit boss in a lesson', () => {
  const at = (name: string, step: number) => {
    const student = new Student(LESSONS.get(name)!, step - 1);
    student.look();
    return student;
  };
  const LEVER_STEPS = ['gus', 'sit-or-walk'].flatMap((name) =>
    LESSONS.get(name)!.steps.flatMap((step, place) =>
      step.ask === 'lever' ? [{ name, place: place + 1, lever: step.lever }] : [],
    ),
  );

  test('looks up at a bet that’s eight times the last one, as he would at the table', () => {
    const student = new Student(LESSONS.get('gus')!);
    expect(student.view.pit).toMatchObject({ stage: 'glancing', chatter: null });
    expect(student.view.pit!.words).toBe('That was a big jump. Gus looks over.');
    student.look();
    expect(student.table.join(' ')).toContain('+$200');
  });

  test('has each of the four levers pulled once, and every one gets him off the phone', () => {
    expect(LEVER_STEPS.map(({ lever }) => lever).toSorted()).toEqual([...LEVERS].toSorted());
    for (const { name, place, lever } of LEVER_STEPS) {
      const student = at(name, place);
      expect([lever, student.view.pit!.stage]).toEqual([lever, 'on the phone']);
      const { keys } = student.view;
      if (keys.type !== 'lever') throw new Error('There’s no lever to pull.');
      // Only the one that it's about. The others say so.
      for (const other of LEVERS) {
        expect([lever, other, keys.whyNot[other]]).toEqual([
          lever,
          other,
          other === lever ? null : NOT_THIS_ONE,
        ]);
        if (other !== lever) student.lesson.pull(other);
      }
      expect(student.view.keys.type).toBe('lever');
      student.lesson.pull(lever);
      student.look();
      expect([lever, student.view.keys.type]).toEqual([lever, 'next']);
      expect([lever, student.view.pit?.stage ?? 'nobody']).toEqual([
        lever,
        lever === 'walk away' ? 'nobody' : 'at the table',
      ]);
      // Once is all it takes.
      const { given } = student.stage;
      const { length } = given;
      student.lesson.pull(lever);
      expect(given.length).toBe(length);
    }
  });

  test('does with each of them what it does at the table', () => {
    const before = new Map<string, number>();
    const cash = (student: Student) => student.shown.seats[2]?.cash ?? null;
    for (const { name, place, lever } of LEVER_STEPS) {
      const student = at(name, place);
      before.set(lever, cash(student)!);
      const { running } = student;
      student.lesson.pull(lever);
      student.look();
      const now = cash(student);
      switch (lever) {
        case 'tip':
          expect(before.get(lever)! - now!).toBe(2_500);
          break;
        case 'drink':
          expect(now).toBe(before.get(lever));
          expect(CHATTER).toContain(student.view.pit!.chatter);
          break;
        case 'sit out':
          expect(now).toBe(before.get(lever));
          expect(student.shown.seats[2]!.hands).toEqual([]);
          expect(student.shown.dealer.length).toBeGreaterThan(1);
          expect(student.running).not.toBe(running);
          break;
        case 'walk away':
          expect(now).toBeNull();
      }
    }
  });

  test('is at the level’s own table, where nobody is in a lesson without him', () => {
    for (const [name, script] of all) {
      const isAboutHim = script.steps.some(({ pit }) => pit);
      expect([name, isAboutHim]).toEqual([name, ['gus', 'sit-or-walk'].includes(name)]);
      if (isAboutHim) expect([script.motel, script.kitchen]).toEqual([undefined, undefined]);
    }
  });
});
