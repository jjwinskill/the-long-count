import { describe, expect, test } from 'vitest';
import { follow, newCount } from '../../counting/count.ts';
import { dollars } from '../../engine/money.ts';
import { cards } from '../../engine/testing/stacked.ts';
import { answerCheck, stripFor, type Question } from '../../progress/count-check.ts';
import { CHIPS } from '../../table/chips.ts';
import {
  adviceText,
  answerText,
  chipsToBetWith,
  hintToBet,
  newsText,
  nothingBet,
  typedAnswer,
  verdictText,
  whyNotText,
} from './wording.ts';

test('a typed count can be written in every way people write numbers', () => {
  const strip = stripFor('running count', 2);
  const typed = ['3', '+3', '-2', '−2', '–2', ' 0 ', '-0', '007'];
  expect(typed.map((text) => typedAnswer(text, strip))).toEqual([3, 3, -2, -2, -2, 0, 0, 7]);
  // Half a count is never an answer, so it's asked again instead of marked wrong.
  for (const nonsense of ['', '-', 'three', '1.5', '2½', '1-', '1+2', '--2', '1e3', '1,000']) {
    expect([nonsense, typedAnswer(nonsense, strip)]).toEqual([nonsense, null]);
  }
});

test('typed decks can be halves, in every way people write those', () => {
  const strip = stripFor('decks left', 2);
  const typed = ['1.5', '1,5', '1½', '1 ½', '½', '.5', '2', '2.0', '1.50', '.50'];
  expect(typed.map((text) => typedAnswer(text, strip))).toEqual([
    1.5, 1.5, 1.5, 1.5, 0.5, 0.5, 2, 2, 1.5, 0.5,
  ]);
  for (const nonsense of ['1.25', '-1', '1.3', '½ deck', 'x1½']) {
    expect([nonsense, typedAnswer(nonsense, strip)]).toEqual([nonsense, null]);
  }
});

test('answers are written with their sign, and decks in halves', () => {
  expect([3, 0, -2].map((answer) => answerText('running count', answer))).toEqual([
    '+3',
    '0',
    '−2',
  ]);
  expect([0, 0.5, 1, 2.5].map((answer) => answerText('decks left', answer))).toEqual([
    '0',
    '½',
    '1',
    '2½',
  ]);
});

describe('how a check came out', () => {
  /** Two decks, with this many low cards seen and this many cards left. */
  const verdict = (question: Question, answer: number, low: number, inShoe: number, level = 8) => {
    const count = newCount();
    const faceUp = cards(Array(low).fill('5').join(' '));
    follow(count, { type: 'shuffled', cards: inShoe, cutAfter: 0, faceUp });
    const judging = { marks: 'half', within: level < 8 ? 1 : 0 } as const;
    const now = { count, cards: { inShoe, notInTray: inShoe }, shuffleDue: false, judging };
    return verdictText(
      answerCheck({ handsToGo: 1, settled: 0, askedAt: 0 }, question, answer, now),
      2,
    );
  };

  test('says the right answer, and the other one when both are fair', () => {
    expect(verdict('running count', 4, 4, 80)).toBe('Right. It’s +4.');
    expect(verdict('decks left', 1.5, 4, 64)).toBe('Right. We’d say 1, and 1½ is fair too.');
    expect(verdict('running count', -4, 4, 80)).toBe('It’s +4, and you said −4.');
    expect(verdict('decks left', 0.5, 4, 64)).toBe(
      'It’s 1, and you said ½. The tray holds about 1 deck of the 2. 1 or 1½ was fine.',
    );
    expect(verdict('decks left', 1, 4, 100)).toBe(
      'It’s 2, and you said 1. The tray holds hardly any cards yet.',
    );
  });

  test('shows the division behind a true count', () => {
    expect(verdict('true count', 1, 7, 104)).toBe(
      'It’s +3, and you said +1. The running count is +7, divided by 2 decks, rounded down.',
    );
    expect(verdict('true count', 0, 7, 104, 7)).toBe(
      'It’s +3, and you said 0. The running count is +7, divided by 2 decks, rounded down. Anything from +2 to +4 was fine.',
    );
    // Whoever didn't divide at all is told what it was that they gave.
    expect(verdict('true count', 7, 7, 104, 7)).toBe(
      'It’s +3, and +7 is the running count. Divide it by 2 decks, and round down. Anything from +2 to +4 was fine.',
    );
    // Where it comes out even there's nothing to round.
    expect(verdict('true count', 6, 6, 104, 7)).toBe(
      'It’s +3, and +6 is the running count. Divide it by 2 decks. Anything from +2 to +4 was fine.',
    );
    expect(verdict('true count', 5, 3, 78)).toContain('is +3, divided by 1½ decks.');
    expect(verdict('true count', 5, 4, 78)).toContain('is +4, divided by 1½ decks, rounded down.');
    expect(verdict('true count', 0, 2, 26)).toContain('is +2, divided by ½ deck.');
  });
});

test('the chips on offer start at the smallest bet, or the chip just below it', () => {
  const offered = (smallest: number) =>
    chipsToBetWith(CHIPS, dollars(smallest), 3).map((chip) => chip / 100);
  expect([1, 5, 25, 50, 10_000].map(offered)).toEqual([
    [1, 5, 25],
    [5, 25, 100],
    [25, 100, 500],
    [25, 100, 500],
    [5_000, 25_000, 100_000],
  ]);
});

test('advice names both plays when both are right', () => {
  expect(adviceText({ best: 'stand', alsoRight: ['hit'], countPlay: null })).toBe('Stand or Hit');
  expect(adviceText({ best: 'double', alsoRight: [], countPlay: null })).toBe('Double');
});

test('an aid that goes away is named, and nothing is said when none does', () => {
  expect(newsText({ nowOnRequest: [] })).toBeNull();
  expect(newsText({ nowOnRequest: ['play advice'] })).toBe(
    'The play advice is hidden now. You can ask for it, and each time counts as a wrong answer.',
  );
  expect(newsText({ nowOnRequest: ['running count', 'bet advice'] })).toBe(
    'The running count and bet advice are hidden now. You can ask for them, and each time counts as a wrong answer.',
  );
});

test('somebody who has just sat down is told how to bet, in the words of that table, and nobody else is', () => {
  const says = (step: string, bet: number, lastBet: number, money?: 'matchsticks') =>
    [true, false].map((isPhone) => hintToBet({ step, bet, lastBet }, money, isPhone));
  expect(says('bet', 0, 0, 'matchsticks')).toEqual([
    'Tap a matchstick to bet.',
    'To bet, click a matchstick or press 1.',
  ]);
  expect(says('bet', 0, 0)).toEqual(['Tap a chip to bet.', 'To bet, click a chip or press 1.']);
  expect(says('bet', 500, 0)).toEqual(['More of them, or Deal.', 'Add another, or deal.']);
  // After the first hand they know, and while it's played there's nothing to bet.
  expect(says('bet', 0, 500)).toEqual([null, null]);
  expect(says('play', 500, 0)).toEqual([null, null]);
  expect([nothingBet('matchsticks'), nothingBet('dollars'), nothingBet(undefined)]).toEqual([
    'Put a matchstick down first.',
    'Put a chip down first.',
    'Put a chip down first.',
  ]);
});

test('every reason why a play isn’t allowed is its own, and says what the rule is', () => {
  const reasons = {
    'not-enough-cash': /cash/,
    'only-on-two-cards': /first two cards/,
    'not-after-a-split': /after a split/,
    'only-on-10-or-11': /10 or 11/,
    'not-a-pair': /pair/,
    'no-more-splits': /Four hands/,
  } as const;
  const said = Object.entries(reasons).map(([refusal, what]) => {
    const words = whyNotText(refusal as keyof typeof reasons);
    expect(words).toMatch(what);
    return words;
  });
  expect(new Set(said).size).toBe(6);
  expect(whyNotText('not-now')).toBe('Not right now.');
});
