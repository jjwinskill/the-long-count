import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import type { Table } from '../engine/table.ts';
import { Game } from '../engine/testing/game.ts';
import { bestBet, RUNNING_COUNT_BETS, TRUE_COUNT_BETS, type BetTable } from './bets.ts';
import { follow, newCount } from './count.ts';
import {
  gradeBet,
  gradeDecksLeft,
  gradeInsurance,
  gradePlay,
  gradeRunningCount,
  gradeTrueCount,
  type CountNow,
} from './grade.ts';
import {
  between,
  callShuffle,
  dealerCard,
  decision,
  placeBet,
  twoCardHands,
  type Decision,
} from './testing/decision.ts';
import { meaning, publishedChart, standsOnSoft18 } from './testing/published.ts';
import type { Marks } from './true-count.ts';

/** The cards left between rounds, when the shoe and the discard tray say the same. */
const left = (inShoe: number) => ({ inShoe, notInTray: inShoe });

/** A running count that makes this true count when exactly two decks are left. */
const atTwoDecks = (trueCount: number): CountNow => ({ running: 2 * trueCount, marks: 'half' });

/** Which of these answers are right. */
function right<Answer>(answers: Answer[], grade: (answer: Answer) => { right: boolean }): Answer[] {
  return answers.filter((answer) => grade(answer).right);
}

describe('grading a running count', () => {
  test('only the exact number is right', () => {
    const grade = (answer: number) => gradeRunningCount(answer, -3);
    expect(right([-5, -4, -3, -2, 3], grade)).toEqual([-3]);
    expect(grade(-4)).toEqual({ right: false, answer: -4, best: -3 });
  });
});

describe('grading a true count', () => {
  const answers = Array.from({ length: 21 }, (_, index) => index - 10);
  const rightOnes = (running: number, inShoe: number, marks: Marks, within: 0 | 1) =>
    right(answers, (answer) => gradeTrueCount(answer, { running, marks }, left(inShoe), within));

  test('through level 7, one off is right and two off is wrong', () => {
    expect(rightOnes(7, 104, 'whole', 1)).toEqual([2, 3, 4]);
    expect(rightOnes(-3, 104, 'whole', 1)).toEqual([-3, -2, -1]);
  });

  test('through level 7, a reading in whole decks is right too, but not one off from that', () => {
    // 84 cards is about 1.6 decks. +8 is 5 with the game's 1½, 4 with 2, and 8 with 1.
    expect(rightOnes(8, 84, 'whole', 1)).toEqual([4, 5, 6, 7, 8]);
    // From level 8 it's half decks: 1½, or 4.95 exactly.
    expect(rightOnes(8, 84, 'half', 0)).toEqual([4, 5]);
  });

  test('from level 8, only the exact number is right when the tray can be read one way', () => {
    expect(rightOnes(7, 104, 'half', 0)).toEqual([3]);
    expect(rightOnes(-3, 104, 'half', 0)).toEqual([-2]);
  });

  test('from level 8, both answers are right when the tray can be read two ways', () => {
    // 2¼ decks: +9 is 4 with 2 decks, and 3 with 2½.
    expect(rightOnes(9, 117, 'half', 0)).toEqual([3, 4]);
  });

  test('a true count is a whole number', () => {
    const grade = gradeTrueCount(3.5, { running: 7, marks: 'whole' }, left(104), 1);
    expect(grade.right).toBe(false);
  });

  test('says what would have been right', () => {
    const grade = gradeTrueCount(6, { running: 9, marks: 'half' }, left(117), 0);
    expect(grade).toEqual({ right: false, answer: 6, best: 3, rightAnswers: { low: 3, high: 4 } });
  });
});

describe('grading decks left', () => {
  const answers = [0, 0.5, 1, 1.25, 1.5, 2, 2.5];

  test('takes whole decks and half decks at first, and only half decks later', () => {
    // 84 cards is about 1.6 decks.
    const by = (marks: Marks) =>
      right(answers, (answer) => gradeDecksLeft(answer, left(84), marks));
    expect([by('whole'), by('half')]).toEqual([[1, 1.5, 2], [1.5]]);
  });

  test('says what would have been right', () => {
    expect(gradeDecksLeft(2.5, left(65), 'half')).toEqual({
      right: false,
      answer: 2.5,
      best: 1.5,
      rightAnswers: [1, 1.5],
    });
  });
});

describe('grading a bet', () => {
  /** The player sits in the middle, beside others with more and less money. */
  const waiting = (inShoe: number, cash = 100_000, smallestBet = 25): Table =>
    between(RENO, { smallestBet, inShoe, cash: [30, 1_000_000, cash] });
  const PLAYER = 2;
  const BETS = [25, 26, 49, 50, 60, 200, 10_000, 100_000];
  const rightBets = (table: Table, count: CountNow, betTable: BetTable, bets = BETS) =>
    right(bets, (bet) => gradeBet(table, PLAYER, dollars(bet), count, betTable));

  const SMALLEST = [25];
  const TWICE_OR_MORE = [50, 60, 200, 10_000, 100_000];

  test('in level 5, a running count of +1 is good: twice the smallest bet or more, no limit', () => {
    const at = (running: number) =>
      rightBets(
        waiting(52, 100_000, 5),
        { running, marks: 'whole' },
        RUNNING_COUNT_BETS,
        [5, 6, 9, 10, 12, 40, 100_000],
      );
    const twiceOrMore = [10, 12, 40, 100_000];
    expect([-6, 0, 1, 2, 9].map(at)).toEqual([[5], [5], twiceOrMore, twiceOrMore, twiceOrMore]);
  });

  test('from level 6, a true count of +2 is good, and half a point less is not', () => {
    const at = (running: number) =>
      rightBets(waiting(104), { running, marks: 'half' }, TRUE_COUNT_BETS);
    // True counts of -3, 1, 1½, 2 and 4.
    expect([-6, 2, 3, 4, 8].map(at)).toEqual([
      SMALLEST,
      SMALLEST,
      SMALLEST,
      TWICE_OR_MORE,
      TWICE_OR_MORE,
    ]);
  });

  test('the running count alone decides in level 5, however few cards are left', () => {
    const count: CountNow = { running: 0, marks: 'whole' };
    expect(rightBets(waiting(26), count, RUNNING_COUNT_BETS)).toEqual(SMALLEST);
    const good: CountNow = { running: 1, marks: 'whole' };
    expect(rightBets(waiting(104), good, RUNNING_COUNT_BETS)).toEqual(TWICE_OR_MORE);
  });

  test('a small bet and a raised one are both right when the tray can be read either way', () => {
    // 1¼ decks: +2 is 2 with 1 deck, and 1 with 1½.
    const table = waiting(65);
    const count: CountNow = { running: 2, marks: 'half' };
    expect(rightBets(table, count, TRUE_COUNT_BETS)).toEqual([...SMALLEST, ...TWICE_OR_MORE]);
  });

  test('a reading in whole decks is right through level 7, but not from level 8', () => {
    // 84 cards is about 1.6 decks: +2 is 2 with 1 deck, and 1 with 1½ or 2.
    const at = (marks: Marks) => rightBets(waiting(84), { running: 2, marks }, TRUE_COUNT_BETS);
    expect(at('whole')).toEqual([...SMALLEST, ...TWICE_OR_MORE]);
    expect(at('half')).toEqual(SMALLEST);
  });

  test('a player who can’t afford twice the smallest bet has to bet all their whole dollars', () => {
    const grade = (cash: number, bets: number[]) =>
      rightBets(waiting(104, cash), atTwoDecks(4), TRUE_COUNT_BETS, bets);
    expect(grade(49, [25, 48, 49])).toEqual([49]);
    expect(grade(37.5, [25, 36, 37])).toEqual([37]);
    expect(grade(25, [25])).toEqual([25]);
  });

  test('a bet that’s already on the table is graded the same as one that isn’t yet', () => {
    const table = placeBet(waiting(104, 40), PLAYER, 30);
    // $10 is left, but $40 could have been bet, and that isn't twice the smallest.
    const grade = gradeBet(table, PLAYER, dollars(30), atTwoDecks(4), TRUE_COUNT_BETS);
    expect(grade).toMatchObject({ right: false, best: dollars(40), rightFrom: dollars(40) });
  });

  test('when a shuffle is due, only the smallest bet is right, whatever the count was', () => {
    for (const betTable of [RUNNING_COUNT_BETS, TRUE_COUNT_BETS]) {
      const table = waiting(52);
      expect(rightBets(table, { running: 9, marks: 'half' }, betTable)).toEqual(TWICE_OR_MORE);
      callShuffle(table);
      expect(rightBets(table, { running: 9, marks: 'half' }, betTable)).toEqual(SMALLEST);
    }
  });

  test('doing what the bet table says is always right', () => {
    const wrong: string[] = [];
    for (const betTable of [RUNNING_COUNT_BETS, TRUE_COUNT_BETS]) {
      for (const marks of ['whole', 'half'] as const) {
        for (let running = -12; running <= 12; running++) {
          for (let inShoe = 5; inShoe <= 103; inShoe += 2) {
            const table = waiting(inShoe, 130);
            const best = bestBet(table, PLAYER, running, betTable);
            if (gradeBet(table, PLAYER, best, { running, marks }, betTable).right) continue;
            wrong.push(`${best} at ${running} with ${inShoe} cards left`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  test('says what would have been right', () => {
    const grade = (bet: number, trueCount: number) =>
      gradeBet(waiting(104), PLAYER, dollars(bet), atTwoDecks(trueCount), TRUE_COUNT_BETS);
    expect(grade(25, 3)).toEqual({
      right: false,
      answer: dollars(25),
      best: dollars(100),
      counts: { low: 3, high: 3 },
      smallestIsRight: false,
      rightFrom: dollars(50),
    });
    expect(grade(100, 1)).toEqual({
      right: false,
      answer: dollars(100),
      best: dollars(25),
      counts: { low: 1, high: 1 },
      smallestIsRight: true,
      rightFrom: null,
    });
  });
});

describe('grading insurance', () => {
  const asked = (hand: string, rest: Partial<Decision> = {}) =>
    decision(RENO, { hand, dealer: 'A', insurance: true, ...rest });
  const answers = (table: Table, count: CountNow | null) =>
    right([true, false], (take) => gradeInsurance(table, take, count));

  test('is never right before the count-based plays are taught', () => {
    expect(answers(asked('10 9'), null)).toEqual([false]);
  });

  test('flips at a true count of exactly +3, whatever anyone holds', () => {
    for (const hand of ['10 9', 'A K', '5 6']) {
      // The card that's face down decides whether insurance wins, and must never show in a grade.
      for (const faceDown of ['K', '9', '4']) {
        const table = asked(hand, { faceDown });
        expect([2, 3, 4].map((count) => answers(table, atTwoDecks(count)))).toEqual([
          [false],
          [true],
          [true],
        ]);
      }
    }
  });

  test('with one deck, taking it is right from +2 on too, and never before', () => {
    const table = decision(HOT_SPRINGS, { hand: '10 9', dealer: 'A', insurance: true, inShoe: 52 });
    const grades = [1, 2, 3].map((running) => answers(table, { running, marks: 'half' }));
    expect(grades).toEqual([[false], [true, false], [true]]);
    // The game's own answer is what's taught.
    expect(gradeInsurance(table, true, { running: 2, marks: 'half' })).toMatchObject({
      best: false,
      eitherIsRight: true,
    });
  });

  test('half a point short of +3 is not enough', () => {
    expect(answers(asked('10 9'), { running: 5, marks: 'half' })).toEqual([false]);
  });

  test('turning it down is right for a player without the cash for it', () => {
    const table = asked('10 9', { cash: 4 });
    expect(answers(table, atTwoDecks(4))).toEqual([false]);
    expect(gradeInsurance(table, false, atTwoDecks(4))).toMatchObject({
      best: false,
      notAllowed: 'not-enough-cash',
    });
  });

  test('both answers are right when the tray can be read either way', () => {
    // 1¼ decks: +4 is 4 with 1 deck, and 2 with 1½.
    const count: CountNow = { running: 4, marks: 'half' };
    expect(answers(asked('10 9', { inShoe: 65 }), count)).toEqual([true, false]);
    expect(gradeInsurance(asked('10 9', { inShoe: 65 }), true, count)).toEqual({
      right: true,
      answer: true,
      best: false,
      eitherIsRight: true,
      trueCounts: { low: 2, high: 4 },
      notAllowed: null,
    });
  });

  test('both are right when this round’s cards make the tray and the shoe differ', () => {
    const count: CountNow = { running: 4, marks: 'half' };
    expect(answers(asked('10 9', { inShoe: 52 }), count)).toEqual([true]);
    expect(answers(asked('10 9', { inShoe: 52, notInTray: 78 }), count)).toEqual([true, false]);
  });

  test('a reading in whole decks is right only while whole decks are enough', () => {
    // 84 cards is about 1.6 decks: +3 is 3 with 1 deck, and 2 with 1½.
    const at = (marks: Marks) => answers(asked('10 9', { inShoe: 84 }), { running: 3, marks });
    expect([at('whole'), at('half')]).toEqual([[true, false], [false]]);
  });
});

describe('grading a play', () => {
  const PLAYS = ['hit', 'stand', 'double', 'split'] as const;
  /** The right plays for a hand like `'10 6 v 10'`. */
  function plays(
    rules: Rules,
    hands: string,
    count: CountNow | null = null,
    rest: Partial<Decision> = {},
  ): string {
    const [hand = '', dealer = ''] = hands.split(' v ');
    const table = decision(rules, { hand, dealer, ...rest });
    return right([...PLAYS], (play) => gradePlay(table, play, count)).join(' or ');
  }

  test('every disagreement between the charts accepts either answer, only where it’s real', () => {
    // The table in section 3 of docs/research/counting-math.md, row by row. The dealer hits soft 17.
    const game = (decks: 1 | 2 | 4 | 6, doubleAfterSplit: boolean): Rules => ({
      ...HOT_SPRINGS,
      decks,
      doubleAfterSplit,
    });
    const found = [
      ['2 6 v 5', true],
      ['5 3 v 6', true],
      ['5 4 v 2', true],
      ['A 2 v 4', true],
      ['A 3 v 4', true],
      ['A 6 v 2', true],
      ['A 7 v 2', true],
      ['2 2 v 3', false],
      ['6 6 v 2', false],
      ['6 6 v 7', true],
      ['7 7 v 8', true],
      ['3 3 v 8', true],
      ['4 4 v 4', true],
      ['7 7 v 10', true],
      ['9 9 v A', true],
    ].map(([hand, das]) =>
      [6, 4, 2, 1].map((decks) => plays(game(decks as 1, das as boolean), hand as string)),
    );
    expect(found).toEqual([
      ['hit', 'hit', 'hit', 'hit or double'],
      ['hit', 'hit', 'hit', 'hit or double'],
      ['hit', 'hit', 'hit or double', 'hit or double'],
      ['hit', 'hit', 'hit', 'hit or double'],
      ['hit', 'hit', 'hit or double', 'hit or double'],
      ['hit', 'hit', 'hit', 'hit or double'],
      ['double', 'double', 'double', 'stand or double'],
      ['hit', 'hit', 'hit', 'hit or split'],
      ['hit', 'hit', 'hit or split', 'hit or split'],
      ['hit', 'hit', 'hit or split', 'hit or split'],
      ['hit', 'hit', 'hit or split', 'hit or split'],
      ['hit', 'hit', 'hit', 'hit or split'],
      ['hit', 'hit', 'hit', 'hit or split'],
      ['hit', 'hit', 'hit', 'hit or stand'],
      ['stand', 'stand', 'stand', 'stand or split'],
    ]);
  });

  test('where the dealer stands on soft 17, three more hands accept either answer', () => {
    const hands = ['6 5 v A', 'A 7 v 2', 'A 8 v 6'];
    expect(hands.map((hand) => plays(LAS_VEGAS, hand))).toEqual([
      'hit or double',
      'stand or double',
      'stand or double',
    ]);
    const hits = { ...LAS_VEGAS, dealerHitsSoft17: true };
    expect(hands.map((hand) => plays(hits, hand))).toEqual(['double', 'double', 'double']);
  });

  test('nothing else is right, for every cell, in all 32 kinds of game', () => {
    const wrong: string[] = [];
    const bothRight = { 'in Reno': 0, 'in Hot Springs': 0, 'in Las Vegas': 0 };
    let cells = 0;
    for (const rules of everyKindOfGame()) {
      const taught = publishedChart({ ...rules, decks: 4, dealerHitsSoft17: true });
      const published = publishedChart(rules);
      for (const { kind, value, dealer, code } of taught) {
        const [hand] = twoCardHands({ kind, value });
        const exact = published.find(
          (cell) => cell.kind === kind && cell.value === value && cell.dealer === dealer,
        );
        if (!hand || !exact) continue;
        cells += 1;
        const should = new Set([meaning(code, value, rules), meaning(exact.code, value, rules)]);
        if (standsOnSoft18(rules, kind, value, dealer)) should.add('stand');
        const is = plays(rules, `${hand} v ${dealerCard(dealer)}`);
        const both = PLAYS.filter((play) => should.has(play)).join(' or ');
        if (is !== both)
          wrong.push(`${hand} v ${dealer}, ${rules.decks} decks: ${is}, not ${both}`);
        if (should.size === 1) continue;
        if (sameGame(rules, RENO)) bothRight['in Reno'] += 1;
        if (sameGame(rules, HOT_SPRINGS)) bothRight['in Hot Springs'] += 1;
        if (sameGame(rules, LAS_VEGAS)) bothRight['in Las Vegas'] += 1;
      }
    }
    expect(wrong).toEqual([]);
    expect(cells).toBe(32 * 320);
    expect(bothRight).toEqual({ 'in Reno': 1, 'in Hot Springs': 13, 'in Las Vegas': 3 });
  });

  test('each count-based play flips at exactly its number', () => {
    const flips = ['hit', 'stand', 'stand'];
    for (const rules of [RENO, LAS_VEGAS, { ...LAS_VEGAS, decks: 6 }] as const) {
      // Whatever is face down, because nobody knows it. A 5 or a king would move the count.
      for (const faceDown of ['5', '9', 'K']) {
        const at = (hand: string, ...counts: number[]) =>
          counts.map((count) => plays(rules, hand, atTwoDecks(count), { faceDown }));
        expect(at('10 6 v 10', -1, 0, 1)).toEqual(flips);
        expect(at('10 5 v 10', 3, 4, 5)).toEqual(flips);
        expect(at('10 2 v 3', 1, 2, 3)).toEqual(flips);
        expect(at('10 2 v 2', 2, 3, 4)).toEqual(flips);
      }
    }
  });

  test('with one deck a 12 may wait for a higher count, and a 16 may hit at 0', () => {
    for (const dealerHitsSoft17 of [true, false]) {
      const rules = { ...HOT_SPRINGS, dealerHitsSoft17 };
      /** With a whole deck left, the running count and the true count are the same. */
      const at = (hand: string, ...counts: number[]) =>
        counts.map((running) => plays(rules, hand, { running, marks: 'half' }, { inShoe: 52 }));
      const [hit, both, stand] = ['hit', 'hit or stand', 'stand'];
      expect(at('10 6 v 10', -1, 0, 1)).toEqual([hit, both, stand]);
      expect(at('10 5 v 10', 3, 4, 5)).toEqual([hit, stand, stand]);
      expect(at('10 2 v 3', 1, 2, 3)).toEqual([hit, both, stand]);
      expect(at('10 2 v 2', 2, 3, 4, 5)).toEqual([hit, both, both, stand]);
    }
  });

  test('with two decks a 12 against a 2 may wait where the dealer stands on soft 17', () => {
    const rules = { ...LAS_VEGAS, decks: 2 } as const;
    const at = (hand: string, ...counts: number[]) =>
      counts.map((count) => plays(rules, hand, atTwoDecks(count)));
    const [hit, both, stand] = ['hit', 'hit or stand', 'stand'];
    expect(at('10 6 v 10', -1, 0, 1)).toEqual([hit, stand, stand]);
    expect(at('10 5 v 10', 3, 4, 5)).toEqual([hit, stand, stand]);
    expect(at('10 2 v 3', 1, 2, 3)).toEqual([hit, stand, stand]);
    expect(at('10 2 v 2', 2, 3, 4, 5)).toEqual([hit, both, both, stand]);
  });

  test('half a point short of the number is not enough, above 0 and below it', () => {
    const short = (hand: string, running: number) => plays(RENO, hand, { running, marks: 'half' });
    expect([
      short('10 6 v 10', -1),
      short('10 5 v 10', 7),
      short('10 2 v 3', 3),
      short('10 2 v 2', 5),
    ]).toEqual(['hit', 'hit', 'hit', 'hit']);
  });

  test('before the count-based plays are taught, following them is wrong', () => {
    expect(plays(RENO, '10 6 v 10', null)).toBe('hit');
    const grade = gradePlay(decision(RENO, { hand: '10 6', dealer: '10' }), 'stand', null);
    expect(grade).toMatchObject({ right: false, best: 'hit', trueCounts: null });
  });

  test('both plays are right when the tray can be read either way', () => {
    // 1¼ decks: +5 is 5 with 1 deck, and 3 with 1½.
    const count: CountNow = { running: 5, marks: 'half' };
    expect(plays(RENO, '10 5 v 10', count, { inShoe: 65 })).toBe('hit or stand');
    // The game reads 65 cards as 1½ decks and 60 as 1, and puts its own answer first.
    const inOrder = [65, 60].map((inShoe) => {
      const table = decision(RENO, { hand: '10 5', dealer: '10', inShoe });
      return gradePlay(table, 'hit', count).rightPlays;
    });
    expect(inOrder).toEqual([
      ['hit', 'stand'],
      ['stand', 'hit'],
    ]);
  });

  test('both are right when this round’s cards make the tray and the shoe differ', () => {
    // 1 deck in the shoe, and 26 more cards that aren't in the tray yet: +4 is 4, or 2 with 1½.
    const count: CountNow = { running: 4, marks: 'half' };
    expect(plays(RENO, '10 5 v 10', count, { inShoe: 52 })).toBe('stand');
    const table = decision(RENO, { hand: '10 5', dealer: '10', inShoe: 52, notInTray: 78 });
    // The game goes by the shoe, so its own answer is still to stand.
    expect(gradePlay(table, 'hit', count)).toMatchObject({
      best: 'stand',
      rightPlays: ['stand', 'hit'],
    });
  });

  /** What's right for the first player at a table that's just been dealt, and by which counts. */
  const dealt = (rules: Rules, hands: string[], dealer: string) => {
    const { table, events } = new Game(rules, { hands, dealer });
    const count = newCount();
    for (const event of events) follow(count, event);
    const now: CountNow = { running: count.running, marks: 'half' };
    const { trueCounts, rightPlays } = gradePlay(table, 'stand', now);
    return [trueCounts?.low, trueCounts?.high, rightPlays.join(' or ')];
  };

  test('the taught number is right by either reading, where the best number is higher', () => {
    // 43 cards are left of one deck, which is 1 deck or ½. A 12 against a 3 stands from +2, and
    // waiting for +3 is right too. Against a 2 that's from +3 and from +5.
    expect(dealt(HOT_SPRINGS, ['10 2', '10 5', '7 8'], '3 10')).toEqual([1, 2, 'hit or stand']);
    expect(dealt(HOT_SPRINGS, ['10 2', '10 5', '7 6'], '2 10')).toEqual([2, 4, 'hit or stand']);
    // 95 cards are left of two decks, which is 2 decks or 1½. It's +3 and +5 here too.
    const twoDecks = { ...LAS_VEGAS, decks: 2 } as const;
    expect(dealt(twoDecks, ['10 2', '6 5', '4 3'], '2 10')).toEqual([2, 3, 'hit or stand']);
  });

  test('the taught chart is right by either reading, where another chart says more', () => {
    // A 6-6 against a 2 is a 12 by the taught chart, which stands from +3. Two decks split it.
    expect(dealt(RENO, ['6 6', '6 5', '7 8'], '2 10')).toEqual([2, 3, 'hit or stand or split']);
  });

  test('a reading in whole decks is right only while whole decks are enough', () => {
    // 84 cards is about 1.6 decks: +4 is 4 with 1 deck, and 2 with 1½.
    const at = (marks: Marks) => plays(RENO, '10 5 v 10', { running: 4, marks }, { inShoe: 84 });
    expect([at('whole'), at('half')]).toEqual(['hit or stand', 'hit']);
  });

  test('either chart can be followed together with the count', () => {
    // Reno plays 6-6 against a 2 as a 12. The two-deck chart splits it.
    expect(plays(RENO, '6 6 v 2', atTwoDecks(2))).toBe('hit or split');
    expect(plays(RENO, '6 6 v 2', atTwoDecks(3))).toBe('stand or split');
  });

  test('the best play is the one that’s taught, even where another chart says more', () => {
    const table = decision(RENO, { hand: '6 6', dealer: '2', cash: 9 });
    expect(gradePlay(table, 'hit', null)).toMatchObject({ best: 'hit', notAllowed: null });
    table.seats[0]!.cash = dollars(10);
    expect(gradePlay(table, 'hit', null).rightPlays).toEqual(['hit', 'split']);
  });

  test('is about the hand whose turn it is, wherever the player sits', () => {
    const game = new Game(LAS_VEGAS, { hands: ['10 7', '8 8'], dealer: '6 10', next: '7 3 9 5' });
    game.play('stand', 'split', 'stand');
    // Seat 1's second hand, 8-3. It has the 9 coming.
    const grade = gradePlay(game.table, 'double', null);
    expect(grade).toMatchObject({ right: true, best: 'double', notAllowed: null });
    expect(grade.cards.map(({ rank }) => rank)).toEqual(['8', '3']);
  });

  test('goes by the count at that moment, with every card so far in it', () => {
    const game = new Game(HOT_SPRINGS, {
      hands: ['10 2', '4 5', '6 6'],
      dealer: '10 7',
      next: '3',
    });
    const count = newCount();
    let followed = 0;
    const grade = (play: 'hit' | 'stand') => {
      for (const event of game.events.slice(followed)) follow(count, event);
      followed = game.events.length;
      return gradePlay(game.table, play, { running: count.running, marks: 'half' });
    };
    // 10, 4, 6, 10, 2, 5 and 6 make +3. With 43 cards left that's +3 or +6, and a 12 hits.
    expect(grade('hit')).toMatchObject({ rightPlays: ['hit'], trueCounts: { low: 3, high: 6 } });
    game.play('hit');
    // The player's own 3 makes the hand 15 and the count +4, which is just enough to stand.
    expect(grade('stand')).toMatchObject({
      rightPlays: ['stand'],
      trueCounts: { low: 4, high: 8 },
    });
  });

  test('says what would have been right, and which count-based play it was', () => {
    const table = decision(RENO, { hand: '10 5', dealer: '10' });
    expect(gradePlay(table, 'hit', atTwoDecks(4))).toEqual({
      right: false,
      answer: 'hit',
      best: 'stand',
      rightPlays: ['stand'],
      cards: table.seats[0]!.hands[0]!.cards,
      dealer: table.dealer.cards[0],
      trueCounts: { low: 4, high: 4 },
      countPlay: { total: 15, against: 10, from: 4 },
      notAllowed: null,
    });
  });

  test('names the count-based play only for hands that have one, and only once it’s taught', () => {
    const countPlay = (hand: string, count: CountNow | null) =>
      gradePlay(decision(RENO, { hand, dealer: '10' }), 'hit', count).countPlay?.from ?? null;
    expect(countPlay('10 5', atTwoDecks(0))).toBe(4);
    expect(countPlay('10 5', null)).toBeNull();
    expect(countPlay('10 4', atTwoDecks(0))).toBeNull();
    expect(countPlay('A 4', atTwoDecks(0))).toBeNull();
    // Always split, so no count changes it.
    expect(countPlay('8 8', atTwoDecks(0))).toBeNull();
  });

  test('says which play the chart wanted when it wasn’t allowed, and why', () => {
    const refused = (rules: Rules, hand: string, rest: Partial<Decision> = {}) =>
      gradePlay(decision(rules, { hand, dealer: '6', ...rest }), 'hit', null).notAllowed;
    expect(refused(RENO, '5 4')).toEqual({ play: 'double', because: 'only-on-10-or-11' });
    expect(refused(LAS_VEGAS, '2 4 5')).toEqual({ play: 'double', because: 'only-on-two-cards' });
    expect(refused(LAS_VEGAS, '8 8', { cash: 9 })).toEqual({
      play: 'split',
      because: 'not-enough-cash',
    });
    expect(refused(LAS_VEGAS, '5 4')).toBeNull();
    // From the middle seat it's still about the cards, and not about whose turn it is.
    expect(refused(RENO, '5 4', { seat: 2 })?.because).toBe('only-on-10-or-11');
    expect(refused(LAS_VEGAS, '6 5', { seat: 2 })).toBeNull();
  });

  test('stays as it was when the table plays on', () => {
    const game = new Game(RENO, { hands: ['10 2'], dealer: '3 7', next: '2 3' });
    const grade = gradePlay(game.table, 'hit', null);
    game.play('hit', 'hit');
    expect(game.dealtTo(0)).toBe('10 2 2 3');
    expect(grade.cards.map(({ rank }) => rank)).toEqual(['10', '2']);
  });
});

function everyKindOfGame(): Rules[] {
  const games: Rules[] = [];
  for (const decks of [1, 2, 4, 6] as const) {
    for (const dealerHitsSoft17 of [true, false]) {
      for (const doubleAfterSplit of [true, false]) {
        for (const doubleOn of ['any-two-cards', '10-or-11'] as const) {
          games.push({ ...LAS_VEGAS, decks, dealerHitsSoft17, doubleAfterSplit, doubleOn });
        }
      }
    }
  }
  return games;
}

function sameGame(a: Rules, b: Rules): boolean {
  return (
    a.decks === b.decks &&
    a.dealerHitsSoft17 === b.dealerHitsSoft17 &&
    a.doubleAfterSplit === b.doubleAfterSplit &&
    a.doubleOn === b.doubleOn
  );
}
