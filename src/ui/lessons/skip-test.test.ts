import { describe, expect, test } from 'vitest';
import { gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { points } from '../../engine/card.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { findLevel } from '../../progress/levels.ts';
import { ranksIn } from '../game/playing.ts';
import { PLAYS } from '../game/sitting.ts';
import { StandIn } from '../game/stand-in.ts';
import { PARTS } from '../levels/parts.ts';
import { LessonTable } from './lesson-table.ts';
import { LESSONS } from './lessons.ts';
import { notSo, range, sentencesIn } from './problems.ts';
import {
  HANDS,
  isPassed,
  OFFER,
  PASS_MARK,
  rightIn,
  scoresOf,
  SkipTest,
  verdictOn,
  type Answer,
} from './skip-test.ts';

const RIGHT = HANDS.map(({ right }) => right);
/** Right but for the hands at these places. */
const wrongAt = (...places: number[]) =>
  RIGHT.map((right, at) => (places.includes(at) ? other(right) : right));
const other = (right: Answer): Answer =>
  right === 'no insurance' ? 'insure' : right === 'hit' ? 'stand' : 'hit';

/** Somebody at the test, with whatever it tells the page around it. */
function takeTest(from: unknown = null) {
  const stage = new StandIn('full');
  const heard: string[] = [];
  const kept: (readonly Answer[])[] = [];
  const { rules, smallestBet } = findLevel(1);
  const taking = new SkipTest(stage, {
    level: { rules, smallestBet },
    from,
    onMove: (answers) => kept.push(answers),
    onDone: (known) =>
      heard.push(['to the lessons', known.join(', ')].filter(Boolean).join(' but ')),
    onPass: () => heard.push('to level 2'),
  });
  const answer = (answer: Answer) => {
    stage.playback.advance(10_000);
    if (answer === 'insure' || answer === 'no insurance') taking.insure(answer === 'insure');
    else taking.play(answer);
  };
  return { taking, stage, heard, kept, answer };
}

describe('the hands', () => {
  test('each have one right answer, in every chart there is and in all three towns', () => {
    for (const { hand, dealer, right } of HANDS) {
      const [one, two] = ranksIn(hand).map((rank) => points({ rank, suit: '♠' }));
      const against = String(points({ rank: ranksIn(dealer)[0]!, suit: '♠' }));
      const kind =
        one === two ? `pair ${one}` : one === 11 ? `soft ${11 + two!}` : `hard ${one! + two!}`;
      if (right !== 'no insurance' && right !== 'insure') {
        expect(notSo({ hands: kind, against, play: right }), hand).toEqual([]);
      }
      for (const rules of [
        HOT_SPRINGS,
        { ...RENO, doubleOn: 'any-two-cards' as const },
        LAS_VEGAS,
      ]) {
        const table = new LessonTable({ rules, smallestBet: 200 }, new StandIn());
        table.deal({ hand, dealer });
        if (right === 'no insurance') {
          expect(gradeInsurance(table.table, false, null)).toMatchObject({
            right: true,
            best: false,
          });
        } else expect(gradePlay(table.table, 'hit', null).rightPlays, hand).toEqual([right]);
      }
    }
  });

  test('cover hitting and standing, doubling, splitting and insurance', () => {
    expect(scoresOf(RIGHT)).toEqual([
      { subject: 'hit-or-stand', name: 'Hit or stand', right: 3, of: 3 },
      { subject: 'doubling', name: 'Doubling', right: 3, of: 3 },
      { subject: 'aces', name: 'Aces', right: 2, of: 2 },
      { subject: 'splitting', name: 'Splitting', right: 3, of: 3 },
      { subject: 'insurance', name: 'Insurance', right: 1, of: 1 },
    ]);
    // Doing the same thing every time gets nowhere, and neither does any one subject.
    for (const play of PLAYS) {
      expect(RIGHT.filter((right) => right === play).length).toBeLessThan(PASS_MARK / 2);
    }
  });
});

describe('who passes', () => {
  /** The exact chance of getting at least the pass mark right, from the chance of each hand. */
  const chanceOf = (each: number[]): number => {
    let ways = [1];
    for (const chance of each) {
      ways = [...ways, 0].map(
        (stay, right) => stay * (1 - chance) + (right > 0 ? ways[right - 1]! * chance : 0),
      );
    }
    return ways.slice(PASS_MARK).reduce((sum, chance) => sum + chance, 0);
  };
  const guessing = HANDS.map(({ hand, dealer, right }) => {
    if (right === 'no insurance') return 1 / 2;
    const table = new LessonTable(findLevel(1), new StandIn());
    table.deal({ hand, dealer });
    return 1 / PLAYS.filter((play) => !table.whyNot(play)).length;
  });

  test('hardly anybody who guesses, and nobody who only knows to hit below 17', () => {
    // 1 in 2,500, as docs/decisions-log.md says.
    expect(chanceOf(guessing)).toBeLessThan(1 / 2_000);
    expect(chanceOf(guessing)).toBeGreaterThan(1 / 4_000);
    const below17 = HANDS.map(({ hand, right }): Answer => {
      if (right === 'no insurance') return right;
      const [one, two] = ranksIn(hand).map((rank) => points({ rank, suit: '♠' }));
      return one! + two! < 17 ? 'hit' : 'stand';
    });
    expect(rightIn(below17)).toBe(6);
    // Nor does it take somebody who has never doubled or split, however well they hit and stand.
    const plain = RIGHT.map((right) => (right === 'double' || right === 'split' ? 'hit' : right));
    expect(rightIn(plain)).toBe(8);
  });

  test('nearly everybody who knows the chart, even if they slip now and then', () => {
    expect(chanceOf(HANDS.map(() => 1))).toBe(1);
    expect(chanceOf(HANDS.map(() => 0.95))).toBeGreaterThan(0.97);
    expect(chanceOf(HANDS.map(() => 0.9))).toBeGreaterThan(0.88);
  });

  test('ten right of twelve, and not nine', () => {
    expect(isPassed(wrongAt(0, 5))).toBe(true);
    expect(isPassed(wrongAt(0, 5, 7))).toBe(false);
    expect(isPassed([])).toBe(false);
  });
});

const places = (...subjects: string[]) =>
  HANDS.flatMap((hand, at) => (subjects.includes(hand.subject) ? [at] : []));

test('at the end it says how many were right, and kindly what to work on', () => {
  expect([
    verdictOn(RIGHT),
    verdictOn(wrongAt(3)),
    verdictOn(wrongAt(...places('doubling'))),
    verdictOn(wrongAt(...places('hit-or-stand', 'splitting'))),
    verdictOn(wrongAt(...places('hit-or-stand', 'insurance'), 1)),
    verdictOn(RIGHT.map(other)),
  ]).toEqual([
    '12 out of 12. You’ve done this before.',
    '11 out of 12. That’ll do, so let’s get to the good part.',
    '9 out of 12. We’ll work on doubling.',
    '6 out of 12. We’ll work on when to hit and splitting.',
    '7 out of 12. We’ll work on when to hit, doubling and insurance.',
    '0 out of 12. Good, there’s nothing to unlearn.',
  ]);
  const said = [OFFER, ...HANDS.map(({ say }) => say)];
  expect(said.filter((text) => sentencesIn(text).length > 2)).toEqual([]);
});

test('every hand belongs to a lesson that teaches exactly that', () => {
  const taughtAtLevel1 = PARTS[1]!.before!.flatMap((part) =>
    'lesson' in part ? [part.lesson] : [],
  );
  const scores = scoresOf([]);
  expect(scores.map(({ subject }) => subject)).toEqual(taughtAtLevel1);
  expect(scores.map(({ name }) => name)).toEqual(
    taughtAtLevel1.map((name) => LESSONS.get(name)!.title),
  );
  for (const { subject, hand, dealer, right } of HANDS) {
    if (right === 'no insurance') continue;
    const [one, two] = ranksIn(hand).map((rank) => points({ rank, suit: '♠' }));
    const against = points({ rank: ranksIn(dealer)[0]!, suit: '♠' });
    const names = [`${one === 11 ? 'soft' : 'hard'} ${one! + two!}`];
    if (one === two) names.push(`pair ${one}`);
    const says = LESSONS.get(subject)!.steps.flatMap(({ teaches = [] }) =>
      teaches.filter((rule) => {
        const [kind, totals] = rule.hands.split(' ');
        return (
          names.some((name) => {
            const [ofKind, total] = name.split(' ');
            return ofKind === kind && range(totals!).includes(Number(total));
          }) && range(rule.against).includes(against)
        );
      }),
    );
    // A pair of nines is only split against a 4, 5 or 6, so against anything else it's 18.
    if (hand !== '9 9')
      expect(
        says.map(({ play }) => play),
        hand,
      ).toContain(right);
  }
});

describe('taking it', () => {
  test('all twelve right goes to level 2, and too few to the lessons', () => {
    for (const [answers, where, button] of [
      [wrongAt(1, 2), 'to level 2', 'On to level 2'],
      // One double and all but one of the others.
      [wrongAt(1, 2, 3), 'to the lessons but aces, insurance', 'Show me'],
      [RIGHT.map(other), 'to the lessons', 'Show me'],
    ] as const) {
      const { taking, heard, kept, answer } = takeTest();
      taking.pick(0);
      answers.forEach(answer);
      expect(kept.at(-1)).toEqual(answers);
      expect(taking.view).toMatchObject({
        words: verdictOn(answers),
        keys: { type: 'next', name: button },
        ready: true,
      });
      expect(taking.view.score).toEqual(scoresOf(answers));
      expect(heard).toEqual([]);
      taking.next();
      expect(heard).toEqual([where]);
    }
  });

  test('somebody who would rather be taught doesn’t have to guess first', () => {
    const { taking, heard, kept } = takeTest();
    expect(taking.view).toMatchObject({ words: OFFER, ready: true, of: 0 });
    // Nothing else does anything yet.
    taking.next();
    taking.play('hit');
    expect(heard).toEqual([]);
    taking.pick(1);
    expect([heard, kept]).toEqual([['to the lessons'], []]);
  });

  test('nothing on the way says whether an answer was right', () => {
    const [good, bad] = [takeTest(), takeTest()];
    good.taking.pick(0);
    bad.taking.pick(0);
    for (const [at, right] of RIGHT.entries()) {
      expect(bad.taking.view).toEqual(good.taking.view);
      expect(good.taking.view).toMatchObject({
        at,
        of: 12,
        words: HANDS[at]!.say,
        sign: null,
        score: null,
      });
      good.answer(right);
      bad.answer(other(right));
    }
    expect(bad.taking.view.words).not.toBe(good.taking.view.words);
  });

  test('an answer counts once, and only when the cards have landed', () => {
    const { taking, stage, kept } = takeTest();
    taking.pick(0);
    taking.play('stand');
    expect(kept).toEqual([]);
    taking.hurry();
    expect(taking.view.ready).toBe(true);
    // It isn't a pair, and nobody asked about insurance.
    taking.play('split');
    taking.insure(false);
    expect(kept).toEqual([]);
    taking.play('stand');
    taking.play('stand');
    expect(kept).toEqual([['stand']]);
    expect(stage.given.length).toBeGreaterThan(0);
  });

  test('closing the page in the middle goes on with the same hand, and no answer comes back', () => {
    const { taking, stage, answer } = takeTest(['hit', 'double', 'split']);
    stage.playback.advance(10_000);
    expect(taking.view).toMatchObject({ at: 3, words: HANDS[3]!.say });
    RIGHT.slice(3).forEach(answer);
    expect(taking.view.words).toBe(verdictOn(wrongAt(0)));
    // At the end too.
    expect(takeTest(RIGHT).taking.view.words).toBe(verdictOn(RIGHT));
    for (const nonsense of ['hit', { answers: [] }, ['run'], [...RIGHT, 'hit'], 3]) {
      expect(takeTest(nonsense).taking.view.words).toBe(OFFER);
    }
  });
});
