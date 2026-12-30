import { describe, expect, test } from 'vitest';
import { gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { points } from '../../engine/card.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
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
function begin(from: unknown = null) {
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
      { subject: 'hit-or-stand', name: 'Hit or stand', right: 6, of: 6 },
      { subject: 'doubling', name: 'Doubling', right: 2, of: 2 },
      { subject: 'aces', name: 'Aces', right: 1, of: 1 },
      { subject: 'splitting', name: 'Splitting', right: 2, of: 2 },
      { subject: 'insurance', name: 'Insurance', right: 1, of: 1 },
    ]);
    // Doing the same thing every time gets nowhere, and neither does any one subject.
    for (const play of PLAYS) {
      expect(RIGHT.filter((right) => right === play).length).toBeLessThan(PASS_MARK / 2);
    }
  });
});

describe('who passes', () => {
  /** The exact chance that this comes true, over every way there is to get each hand right or wrong. */
  const chanceOf = (each: number[], isTrue: (answers: Answer[]) => boolean): number => {
    let sum = 0;
    for (let way = 0; way < 2 ** each.length; way++) {
      const isRight = each.map((_, at) => Boolean(way & (2 ** at)));
      const answers = RIGHT.map((right, at) => (isRight[at] ? right : other(right)));
      if (!isTrue(answers)) continue;
      sum += each.reduce((all, chance, at) => all * (isRight[at] ? chance : 1 - chance), 1);
    }
    return sum;
  };
  const guessing = HANDS.map(({ hand, dealer, right }) => {
    if (right === 'no insurance') return 1 / 2;
    const table = new LessonTable(findLevel(1), new StandIn());
    table.deal({ hand, dealer });
    return 1 / PLAYS.filter((play) => !table.whyNot(play)).length;
  });

  /** What somebody would answer who goes by a rule of their own, and by the chart for the rest. */
  const except = (rule: (total: number, dealer: number, answer: Answer) => Answer | null) =>
    HANDS.map(({ hand, dealer, right }) => {
      const [one, two] = ranksIn(hand).map((rank) => points({ rank, suit: '♠' }));
      const shows = points({ rank: ranksIn(dealer)[0]!, suit: '♠' });
      return (right === 'no insurance' ? null : rule(one! + two!, shows, right)) ?? right;
    });
  const isStiff = (total: number) => total >= 12 && total <= 16;

  test('hardly anybody who guesses, and nobody who only knows to hit below 17', () => {
    // Ten right alone would let 1 in 2,025 through. With the rule about hitting it's 1 in 2,509,
    // which is the 1 in 2,500 in docs/decisions-log.md.
    const oneIn = (isTrue: (answers: Answer[]) => boolean) =>
      Math.round(1 / chanceOf(guessing, isTrue));
    expect(oneIn((answers) => rightIn(answers) >= PASS_MARK)).toBe(2_025);
    expect(oneIn(isPassed)).toBe(2_509);
    const below17 = except((total) => (total < 17 ? 'hit' : 'stand'));
    expect([rightIn(below17), isPassed(below17)]).toEqual([6, false]);
    const neverBusts = except((total) => (total < 12 ? 'hit' : 'stand'));
    expect(isPassed(neverBusts)).toBe(false);
  });

  test('nobody with a habit that would fail them at level 2, however well they know the rest', () => {
    // Played out, each of these passes level 2 about half the time or less, and the first one never.
    const wontHit = except((total, dealer, right) =>
      isStiff(total) && dealer >= 7 && right === 'hit' ? 'stand' : null,
    );
    expect([rightIn(wontHit), isPassed(wontHit)]).toEqual([9, false]);
    const wontHit15 = except((total, dealer, right) =>
      total >= 15 && dealer >= 7 && right === 'hit' ? 'stand' : null,
    );
    expect([rightIn(wontHit15), isPassed(wontHit15)]).toEqual([10, false]);
    const wontHitAgainstTen = except((total, dealer, right) =>
      isStiff(total) && dealer >= 10 && right === 'hit' ? 'stand' : null,
    );
    expect([rightIn(wontHitAgainstTen), isPassed(wontHitAgainstTen)]).toEqual([10, false]);
    const wontStand = except((total, _, right) =>
      isStiff(total) && right === 'stand' ? 'hit' : null,
    );
    expect([rightIn(wontStand), isPassed(wontStand)]).toEqual([10, false]);
    // One slip there is only a slip.
    expect(isPassed(wrongAt(2))).toBe(true);
  });

  test('everybody who knows the chart for some other game that’s played a lot', () => {
    // In much of Europe only 9, 10 and 11 can be doubled, or only 10 and 11.
    const from9 = except((total, _, right) => (right === 'double' && total > 11 ? 'hit' : null));
    expect(isPassed(from9)).toBe(true);
    const from10 = except((total, _, right) =>
      right === 'double' && (total > 11 || total < 10) ? 'hit' : null,
    );
    expect(isPassed(from10)).toBe(true);
    // The dealer takes no second card there until everybody has played, so nobody puts more money
    // against a ten or an ace.
    const more = HANDS.filter(({ right }) => right === 'double' || right === 'split');
    expect(more.filter(({ dealer }) => /^(?:10|J|Q|K|A) /.test(dealer))).toEqual([]);
  });

  test('nearly everybody who knows the chart, even if they slip now and then', () => {
    const random = seededRandom(1010);
    /** How many of so many people pass who get this share of hands wrong. */
    const passes = (slips: number, people: number) => {
      let passed = 0;
      for (let one = 0; one < people; one++) {
        if (isPassed(RIGHT.map((right) => (random() < slips ? other(right) : right)))) passed += 1;
      }
      return passed / people;
    };
    expect(isPassed(RIGHT)).toBe(true);
    // 96 in 100 of those who slip on one hand in 20, which is about as many as pass level 2.
    expect(passes(0.05, 20_000)).toBeGreaterThan(0.94);
    expect(passes(0.1, 20_000)).toBeGreaterThan(0.8);
  });

  test('ten right of twelve, and not nine', () => {
    expect(isPassed(wrongAt(1, 4))).toBe(true);
    expect(isPassed(wrongAt(1, 4, 6))).toBe(false);
    expect(isPassed([])).toBe(false);
  });
});

const places = (...subjects: string[]) =>
  HANDS.flatMap((hand, at) => (subjects.includes(hand.subject) ? [at] : []));

test('at the end it says how many were right, and kindly what to work on', () => {
  expect([
    verdictOn(RIGHT),
    verdictOn(wrongAt(3)),
    // Two of these are too many, and two others aren't.
    verdictOn(wrongAt(2, 5)),
    verdictOn(wrongAt(...places('doubling', 'aces'))),
    verdictOn(wrongAt(...places('hit-or-stand', 'splitting'))),
    verdictOn(wrongAt(...places('hit-or-stand', 'insurance'), 1)),
    verdictOn(RIGHT.map(other)),
  ]).toEqual([
    '12 out of 12. You’ve done this before.',
    '11 out of 12. That’ll do, so let’s get to the good part.',
    '10 out of 12. We’ll work on when to hit.',
    '9 out of 12. We’ll work on doubling and aces.',
    '4 out of 12. We’ll work on when to hit and splitting.',
    '4 out of 12. We’ll work on when to hit, doubling and insurance.',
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
      [wrongAt(1, 2, 3), 'to the lessons but aces, insurance', 'Show me'],
      [RIGHT.map(other), 'to the lessons', 'Show me'],
    ] as const) {
      const { taking, heard, kept, answer } = begin();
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
    const { taking, heard, kept } = begin();
    expect(taking.view).toMatchObject({ words: OFFER, ready: true, of: 0 });
    // Nothing else does anything yet.
    taking.next();
    taking.play('hit');
    expect(heard).toEqual([]);
    taking.pick(1);
    expect([heard, kept]).toEqual([['to the lessons'], []]);
  });

  test('nothing on the way says whether an answer was right', () => {
    const [good, bad] = [begin(), begin()];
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
    const { taking, stage, kept } = begin();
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
    const { taking, stage, answer } = begin(['hit', 'double', 'hit']);
    stage.playback.advance(10_000);
    expect(taking.view).toMatchObject({ at: 3, words: HANDS[3]!.say });
    RIGHT.slice(3).forEach(answer);
    expect(taking.view.words).toBe(verdictOn(wrongAt(0)));
    // At the end too.
    expect(begin(RIGHT).taking.view.words).toBe(verdictOn(RIGHT));
    for (const nonsense of ['hit', { answers: [] }, ['run'], [...RIGHT, 'hit'], 3]) {
      expect(begin(nonsense).taking.view.words).toBe(OFFER);
    }
  });
});
