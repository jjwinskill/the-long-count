import { describe, expect, test } from 'vitest';
import { act } from '../engine/act.ts';
import { dollars } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import { seededRandom, shuffle } from '../engine/shuffle.ts';
import { cardsToShuffle, openTable, SEATS } from '../engine/table.ts';
import { exactChart, TAUGHT_CHART } from './chart.ts';
import { bestPlay, shouldInsure } from './strategy.ts';
import { decision, type Decision } from './testing/decision.ts';

/** The best play for a hand like `'10 6 v 10'`, by the chart alone unless there's a true count. */
function best(
  rules: Rules,
  hands: string,
  { trueCount = null, ...rest }: { trueCount?: number | null } & Partial<Decision> = {},
): string {
  const [hand = '', dealer = ''] = hands.split(' v ');
  return bestPlay(decision(rules, { hand, dealer, ...rest }), trueCount);
}

describe('when the chart says to double but the rules don’t allow it', () => {
  test('three cards: 11 or less and soft 17 or less hit, but soft 18 and 19 stand', () => {
    const hands = ['2 4 5 v 6', '2 3 4 v 5', 'A 2 4 v 4', 'A A 2 v 5', 'A 3 4 v 4', 'A 2 6 v 6'];
    const plays = hands.map((hand) => best(HOT_SPRINGS, hand));
    expect(plays).toEqual(['hit', 'hit', 'hit', 'hit', 'stand', 'stand']);
  });

  test('in Reno, 9 and soft 17 hit, soft 18 and 19 stand, and 10 and 11 still double', () => {
    const hands = ['5 4 v 6', 'A 6 v 5', 'A 7 v 4', 'A 8 v 6', '6 4 v 9', '6 5 v A'];
    const plays = hands.map((hand) => best(RENO, hand));
    expect(plays).toEqual(['hit', 'hit', 'stand', 'stand', 'double', 'double']);
  });

  test('after a split: 11 doubles in Las Vegas and hits in Reno', () => {
    expect(best(LAS_VEGAS, '8 3 v 6', { hands: 2 })).toBe('double');
    expect(best(RENO, '8 3 v 6', { hands: 2 })).toBe('hit');
  });

  test('without the cash for it: 11 hits, and soft 18 stands', () => {
    expect(best(LAS_VEGAS, '6 5 v 6', { cash: 10 })).toBe('double');
    expect(best(LAS_VEGAS, '6 5 v 6', { cash: 9 })).toBe('hit');
    expect(best(LAS_VEGAS, 'A 7 v 6', { cash: 9 })).toBe('stand');
  });
});

describe('when the chart says to split but the player can’t', () => {
  test('the pair is played as its total, and two aces as a soft 12', () => {
    const pairs = ['8 8 v 10', '8 8 v 6', '9 9 v 9', '2 2 v 5', '7 7 v 3', 'A A v 6'];
    const short = pairs.map((hand) => best(LAS_VEGAS, hand, { cash: 9 }));
    expect(short).toEqual(['hit', 'stand', 'stand', 'hit', 'stand', 'hit']);
    const rich = pairs.map((hand) => best(LAS_VEGAS, hand, { cash: 10 }));
    expect(new Set(rich)).toEqual(new Set(['split']));
  });

  test('it’s the same with four hands already', () => {
    expect(best(LAS_VEGAS, '8 8 v 10', { hands: 3 })).toBe('split');
    expect(best(LAS_VEGAS, '8 8 v 10', { hands: 4 })).toBe('hit');
  });
});

describe('the count-based plays', () => {
  test('without a true count, only the chart counts', () => {
    const hands = ['10 6 v 10', '10 5 v 10', '10 2 v 3', '10 2 v 2'];
    expect(hands.map((hand) => best(RENO, hand))).toEqual(['hit', 'hit', 'hit', 'hit']);
    expect(hands.map((hand) => best(RENO, hand, { trueCount: 9 }))).toEqual([
      'stand',
      'stand',
      'stand',
      'stand',
    ]);
  });

  test('are for a hard total of any number of cards, against any card worth ten', () => {
    const hands = ['9 7 v K', '10 6 v J', '5 4 7 v 10', '2 2 2 3 7 v Q', 'A 5 10 v 10'];
    const at = (trueCount: number) => hands.map((hand) => best(RENO, hand, { trueCount }));
    expect(at(-1)).toEqual(['hit', 'hit', 'hit', 'hit', 'hit']);
    expect(at(0)).toEqual(['stand', 'stand', 'stand', 'stand', 'stand']);
  });

  test('are not for soft hands, which can’t bust', () => {
    const hands = ['A 5 v 10', 'A 4 v 10', 'A 2 3 v 10', 'A A v 2'];
    const plays = hands.map((hand) => best(RENO, hand, { trueCount: 9, cash: 9 }));
    expect(plays).toEqual(['hit', 'hit', 'hit', 'hit']);
  });

  test('are not for other hands, however high the count is', () => {
    const hands = ['10 6 v 9', '10 6 v A', '10 5 v 9', '10 4 v 10', '10 2 v 7', '6 5 v 10'];
    const plays = hands.map((hand) => best(RENO, hand, { trueCount: 20 }));
    expect(plays).toEqual(['hit', 'hit', 'hit', 'hit', 'hit', 'double']);
  });

  test('come after a split: a pair of 8s stands against a 10 only when it can’t be split', () => {
    expect(best(RENO, '8 8 v 10', { trueCount: 0 })).toBe('split');
    expect(best(RENO, '8 8 v 10', { trueCount: 0, cash: 9 })).toBe('stand');
    expect(best(RENO, '8 8 v 10', { trueCount: -1, cash: 9 })).toBe('hit');
  });

  test('are for 6-6 against a 2 in Reno, where the chart plays it as a 12', () => {
    expect(best(RENO, '6 6 v 2', { trueCount: 2 })).toBe('hit');
    expect(best(RENO, '6 6 v 2', { trueCount: 3 })).toBe('stand');
    expect(best(LAS_VEGAS, '6 6 v 2', { trueCount: 3 })).toBe('split');
  });
});

describe('insurance', () => {
  test('is taken from a true count of +3, and never without one', () => {
    expect([-5, 0, 2, 3, 4, 20].map(shouldInsure)).toEqual([false, false, false, true, true, true]);
    expect(shouldInsure(null)).toBe(false);
  });
});

test('one deck stands on 7-7 against a 10, but hits any other 14', () => {
  const play = (hand: string) =>
    bestPlay(decision(HOT_SPRINGS, { hand, dealer: '10' }), null, exactChart(HOT_SPRINGS));
  expect([play('7 7'), play('10 4'), play('2 5 7')]).toEqual(['stand', 'hit', 'hit']);
});

test('the best play is always one the rules allow, over a long run in every town', () => {
  const refused: string[] = [];
  const made = { hit: 0, stand: 0, double: 0, split: 0 };
  for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
    const table = openTable(rules, dollars(5));
    const random = seededRandom(5);
    for (let step = 0; step < 6000; step++) {
      if (table.waitingFor === 'shuffle') {
        act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) });
      } else if (table.waitingFor === 'bets') {
        for (let seat = 0; seat < SEATS; seat++) {
          // From $10, which only covers the bet, to $60. So some of them can't double or split.
          act(table, { type: 'leave', seat });
          act(table, { type: 'sit', seat, cash: dollars(10 + Math.floor(random() * 6) * 10) });
          act(table, { type: 'bet', seat, bet: dollars(10) });
        }
        act(table, { type: 'deal' });
      } else if (table.waitingFor === 'insurance') {
        act(table, { type: 'insure', seat: table.turn!.seat, take: false });
      } else {
        const trueCount = Math.floor(random() * 12) - 5;
        const type = bestPlay(table, trueCount, random() < 0.5 ? TAUGHT_CHART : exactChart(rules));
        made[type] += 1;
        const refusal = act(table, { type, seat: table.turn!.seat });
        if (refusal) refused.push(`${type}: ${refusal}`);
      }
    }
  }
  expect(refused).toEqual([]);
  expect(Math.min(...Object.values(made))).toBeGreaterThan(100);
});
