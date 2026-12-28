import { describe, expect, test } from 'vitest';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';
import { Game } from '../engine/testing/game.ts';
import { exactChart, TAUGHT_CHART } from './chart.ts';
import { bestPlay, countPlayNow, shouldInsure } from './strategy.ts';
import {
  dealerCard,
  decision,
  threeCardHands,
  twoCardHands,
  type Decision,
} from './testing/decision.ts';
import { playALot } from './testing/play.ts';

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

describe('whose hand it is', () => {
  test('after a split, each hand gets its own best play', () => {
    const game = new Game(LAS_VEGAS, { hands: ['8 8'], dealer: '6 10', next: '7 3 9 5' });
    // 8-7 stands against a 6. Then 8-3 doubles.
    const plays: string[] = [];
    for (let turn = 0; turn < 4 && game.table.waitingFor === 'play'; turn++) {
      const play = bestPlay(game.table, null);
      plays.push(play);
      game.play(play);
    }
    expect(plays).toEqual(['split', 'stand', 'double']);
    expect([game.dealtTo(0, 0), game.dealtTo(0, 1)]).toEqual(['8 8 7', '3 9']);
  });

  test('every seat gets the best play for its own cards and its own cash', () => {
    const game = new Game(LAS_VEGAS, { hands: ['10 7', '6 5', '6 5'], dealer: '6 10' });
    game.play('stand');
    expect(bestPlay(game.table, null)).toBe('double');
    game.table.seats[1]!.cash = 0;
    expect(bestPlay(game.table, null)).toBe('hit');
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

  test('are for a hard total of any number of cards, in every town and after a split', () => {
    const cases = [
      { hands: ['9 7 v K', '10 6 v J', '5 4 7 v 10', '2 2 2 3 7 v Q', 'A 5 10 v 10'], from: 0 },
      { hands: ['10 5 v K', '9 6 v 10', '5 4 6 v J', 'A 4 10 v Q'], from: 4 },
      { hands: ['10 2 v 3', '9 3 v 3', '5 4 3 v 3', '2 2 8 v 3', 'A A 10 v 3'], from: 2 },
      { hands: ['10 2 v 2', '9 3 v 2', '5 4 3 v 2', '2 2 8 v 2', 'A A 10 v 2'], from: 3 },
    ];
    const wrong: string[] = [];
    for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
      for (const split of [1, 2]) {
        for (const { hands, from } of cases) {
          for (const hand of hands) {
            const below = best(rules, hand, { trueCount: from - 1, hands: split });
            const at = best(rules, hand, { trueCount: from, hands: split });
            if (below === 'hit' && at === 'stand') continue;
            wrong.push(`${hand} with ${rules.decks} decks: ${below}, then ${at}`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
  });

  test('are not for soft hands, which can’t bust', () => {
    const hands = ['A 5 v 10', 'A 4 v 10', 'A 2 3 v 10', 'A A v 2'];
    const plays = hands.map((hand) => best(RENO, hand, { trueCount: 9, cash: 9 }));
    expect(plays).toEqual(['hit', 'hit', 'hit', 'hit']);
  });

  test('leave every other cell of the chart alone, however high or low the count is', () => {
    const changed = new Set<string>();
    let looked = 0;
    for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
      for (let dealer = 2; dealer <= 11; dealer++) {
        for (const [kind, most] of [
          ['hard', 20],
          ['soft', 20],
          ['pair', 11],
        ] as const) {
          for (let value = 2; value <= most; value++) {
            const three = kind === 'pair' ? [] : threeCardHands({ kind, value });
            for (const hand of [...twoCardHands({ kind, value }), ...three]) {
              const table = decision(rules, { hand, dealer: dealerCard(dealer) });
              const chart = bestPlay(table, null);
              for (const trueCount of [-20, -2, -1, 1, 5, 20]) {
                looked += 1;
                if (bestPlay(table, trueCount) === chart) continue;
                changed.add(`${kind} ${value} v ${dealer}`);
              }
            }
          }
        }
      }
    }
    // The last one is only in Reno, where 6-6 against a 2 isn't split.
    expect([...changed].sort()).toEqual([
      'hard 12 v 2',
      'hard 12 v 3',
      'hard 15 v 10',
      'hard 16 v 10',
      'pair 6 v 2',
    ]);
    expect(looked).toBeGreaterThan(20_000);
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

describe('naming the count-based play', () => {
  const named = (rules: Rules, hands: string, rest: Partial<Decision> = {}) => {
    const [hand = '', dealer = ''] = hands.split(' v ');
    return countPlayNow(decision(rules, { hand, dealer, ...rest }));
  };

  test('works for the hands that have one', () => {
    expect(named(RENO, '10 6 v K')).toEqual({ total: 16, against: 10, from: 0 });
    expect(named(LAS_VEGAS, '5 4 3 v 2')).toEqual({ total: 12, against: 2, from: 3 });
    expect(named(RENO, '6 6 v 2')).toEqual({ total: 12, against: 2, from: 3 });
  });

  test('gives nothing for other hands, soft hands, and pairs that are split anyway', () => {
    const hands = ['10 4 v 10', '10 6 v 9', 'A 5 v 10', '8 8 v 10', '6 6 v 3', '10 7 v 10'];
    expect(hands.map((hand) => named(RENO, hand))).toEqual(hands.map(() => null));
  });

  test('gives it for a pair that can’t be split', () => {
    expect(named(RENO, '8 8 v 10', { cash: 9 })?.total).toBe(16);
  });
});

describe('insurance', () => {
  const table = (rest: Partial<Decision> = {}) =>
    decision(RENO, { hand: '10 9', dealer: 'A', insurance: true, ...rest });

  test('is taken from a true count of +3, and never without one', () => {
    const takes = [-5, 0, 2, 3, 4, 20].map((count) => shouldInsure(table(), count));
    expect(takes).toEqual([false, false, false, true, true, true]);
    expect(shouldInsure(table(), null)).toBe(false);
  });

  test('is not advised to a player without the cash for it, which is half the bet', () => {
    // In the middle seat, beside players who could afford it.
    for (const seat of [0, 2]) {
      const advice = [5, 4].map((cash) => shouldInsure(table({ cash, seat }), 9));
      expect(advice).toEqual([true, false]);
    }
  });
});

test('one deck stands on 7-7 against a 10, but only while it’s a pair', () => {
  const play = (hand: string) =>
    bestPlay(decision(HOT_SPRINGS, { hand, dealer: '10' }), null, exactChart(HOT_SPRINGS));
  expect([play('7 7'), play('10 4'), play('7 7 2')]).toEqual(['stand', 'hit', 'hit']);
});

test('the best play is always one the rules allow, over a long run in every town', () => {
  for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
    // From $10, which only covers the bet, to $60. So some of them can't double or split.
    const run = playALot({ rules, seed: 5, actions: 6000, tens: 6 }, (table, random) => {
      const trueCount = Math.floor(random() * 12) - 5;
      return bestPlay(table, trueCount, random() < 0.5 ? TAUGHT_CHART : exactChart(rules));
    });
    expect(run.refused).toEqual([]);
    expect(Math.min(...Object.values(run.made))).toBeGreaterThan(20);
  }
});
