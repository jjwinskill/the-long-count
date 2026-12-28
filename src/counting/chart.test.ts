import { describe, expect, test } from 'vitest';
import { HOT_SPRINGS, LAS_VEGAS, type Rules } from '../engine/rules.ts';
import { exactChart, TAUGHT_CHART, type Chart } from './chart.ts';
import { bestPlay } from './strategy.ts';
import { dealerCard, decision, twoCardHands } from './testing/decision.ts';
import { meaning, publishedChart } from './testing/published.ts';

/** Every square where the chart gives another play than the published one, for any hand on it. */
function differences(chart: Chart, rules: Rules): { squares: number; wrong: string[] } {
  const wrong: string[] = [];
  let squares = 0;
  for (const { kind, value, dealer, code } of publishedChart(rules)) {
    const hands = twoCardHands({ kind, value });
    if (hands.length > 0) squares += 1;
    for (const hand of hands) {
      const table = decision(rules, { hand, dealer: dealerCard(dealer) });
      const says = bestPlay(table, null, chart);
      const should = meaning(code, value, rules);
      if (says !== should) wrong.push(`${hand} against ${dealer}: ${says}, not ${should}`);
    }
  }
  return { squares, wrong };
}

// 16 hard totals (5 to 20), 8 soft ones (13 to 20) and 8 pairs, against 10 dealer cards.
const ALL_SQUARES = (16 + 8 + 8) * 10;

const H17: Rules = { ...LAS_VEGAS, dealerHitsSoft17: true };

describe('the chart the game teaches', () => {
  test('matches the published chart for 4 to 8 decks in every cell', () => {
    expect(differences(TAUGHT_CHART, H17)).toEqual({ squares: ALL_SQUARES, wrong: [] });
  });

  test('matches it where a split hand can’t be doubled, too', () => {
    const rules: Rules = { ...H17, doubleAfterSplit: false };
    expect(differences(TAUGHT_CHART, rules)).toEqual({ squares: ALL_SQUARES, wrong: [] });
  });
});

describe('the charts for other games', () => {
  const both = (rules: Rules) =>
    [true, false].map((doubleAfterSplit) =>
      differences(exactChart(rules), { ...rules, doubleAfterSplit }),
    );
  const everyCell = { squares: ALL_SQUARES, wrong: [] };

  test('one deck matches its published chart when the dealer hits soft 17', () => {
    expect(both(HOT_SPRINGS)).toEqual([everyCell, everyCell]);
  });

  test('one deck matches its published chart when the dealer stands on soft 17', () => {
    // The published chart starts at 5, because a 4 is always a pair of twos.
    expect(both({ ...HOT_SPRINGS, dealerHitsSoft17: false })).toEqual([everyCell, everyCell]);
  });

  test('two decks match their published chart when the dealer hits soft 17', () => {
    expect(both({ ...H17, decks: 2 })).toEqual([everyCell, everyCell]);
  });

  test('two decks match when the dealer stands, except soft 18 against an ace', () => {
    // The chart says to hit. The text below it says that standing is better in the long run.
    const soft18 = ['7 A', 'A 7'].map((hand) => `${hand} against 11: stand, not hit`);
    const allButOne = { squares: ALL_SQUARES, wrong: soft18 };
    expect(both({ ...LAS_VEGAS, decks: 2 })).toEqual([allButOne, allButOne]);
  });

  test('four and six decks match their published chart, whatever the dealer does', () => {
    for (const decks of [4, 6] as const) {
      expect(both({ ...H17, decks })).toEqual([everyCell, everyCell]);
      expect(both({ ...LAS_VEGAS, decks })).toEqual([everyCell, everyCell]);
    }
  });
});
