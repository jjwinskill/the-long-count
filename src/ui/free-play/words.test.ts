import { describe, expect, test } from 'vitest';
import { act } from '../../engine/act.ts';
import { dollars } from '../../engine/money.ts';
import { cardsToShuffle, openTable } from '../../engine/table.ts';
import type { TableEvent } from '../../engine/events.ts';
import {
  DECKS,
  OTHERS,
  RULES_FROM,
  rulesOf,
  SMALLEST_BETS,
  USUAL_TABLE,
  type TableChoice,
} from '../../progress/free-play.ts';
import { ranksIn, stack } from '../game/playing.ts';
import { sentencesIn, wordsIn } from '../lessons/problems.ts';
import { TAUGHT_NUMBERS } from '../../counting/count-plays.ts';
import { FINISHED_LEVEL, LEVELS } from '../../progress/levels.ts';
import {
  ABOUT_NUMBERS,
  ABOUT_PLAYS,
  backText,
  CLEARING,
  costText,
  DAMAGED,
  goodCountText,
  LEAVES_A_BET,
  PLAYED_OUT,
  NEWER,
  OVER_A_NEWER_ONE,
  rulesText,
  shareText,
  summaryText,
  TABLE_NOT_KEPT,
  watchingText,
  wonText,
} from './words.ts';

const at = (change: Partial<TableChoice>, sixToFive = false): TableChoice => {
  const table = { ...USUAL_TABLE, ...change };
  if (!sixToFive) return table;
  return { ...table, rulesFrom: 'own', own: { ...table.own, blackjackPays: '6-to-5' } };
};
const EVERY: TableChoice[] = DECKS.flatMap((decks) =>
  OTHERS.flatMap((others) =>
    SMALLEST_BETS.flatMap((smallestBet) =>
      RULES_FROM.flatMap((rulesFrom) => [
        at({ decks, others, smallestBet, rulesFrom }),
        at({ decks, others, smallestBet, rulesFrom }, true),
      ]),
    ),
  ),
);

/** What a blackjack really wins at a table, with the smallest bet on it. */
function blackjackAt(choice: TableChoice): number {
  const table = openTable(rulesOf(choice), choice.smallestBet);
  const events: TableEvent[] = [];
  act(table, { type: 'shuffle', shoe: stack(cardsToShuffle(table), ranksIn('A 9 K 7')) }, events);
  act(table, { type: 'sit', seat: 0, cash: dollars(1_000) }, events);
  act(table, { type: 'bet', seat: 0, bet: choice.smallestBet }, events);
  act(table, { type: 'deal' }, events);
  const settled = events.find((event) => event.type === 'settled');
  return settled?.type === 'settled' ? settled.net : NaN;
}

describe('what 6 to 5 costs', () => {
  test('is what a blackjack really pays there, less than at 3 to 2, and what that comes to', () => {
    for (const decks of DECKS) {
      for (const smallestBet of SMALLEST_BETS) {
        const [bad, good] = [at({ decks, smallestBet }, true), at({ decks, smallestBet })];
        const said = costText(bad)!
          .match(/\$\d(?:[\d.,]*\d)?/g)!
          .map((one) => 100 * Number(one.slice(1)));
        const [bet, pays, instead, inAll] = said;
        expect([bet, pays, instead]).toEqual([smallestBet, blackjackAt(bad), blackjackAt(good)]);
        // Between 1.35 and 1.4 bets in 100 hands, as published and as measured.
        expect(inAll! / smallestBet).toBeGreaterThan(1.35);
        expect(inAll! / smallestBet).toBeLessThanOrEqual(1.4);
        expect(inAll! % 100).toBe(0);
      }
    }
  });

  test('is said nowhere else', () => {
    const said = EVERY.filter((choice) => costText(choice) !== null);
    expect(said.every((choice) => rulesOf(choice).blackjackPays === '6-to-5')).toBe(true);
    expect(said).toHaveLength(EVERY.length / 2);
    // The rules that somebody chose once say nothing about a town's.
    expect(costText({ ...at({}, true), rulesFrom: 'reno' })).toBeNull();
  });
});

describe('a table in words', () => {
  test('is what was picked', () => {
    expect(summaryText(USUAL_TABLE)).toBe(
      'Las Vegas rules, four decks, two others at the table. You start with $2,500.',
    );
    const own = at({ decks: 1, others: 0, smallestBet: dollars(5), rulesFrom: 'own' });
    expect(summaryText(own)).toBe(
      'Your own rules, one deck, nobody else at the table. You start with $500.',
    );
    // Nothing that differs is left out.
    const own16 = EVERY.filter(({ rulesFrom }) => rulesFrom !== 'own');
    expect(new Set(own16.map((choice) => summaryText(choice))).size).toBe(own16.length);
  });

  test('has its rules in a line each, and says when to bet more', () => {
    for (const choice of EVERY) {
      const list = rulesText(choice);
      expect(list).toHaveLength(6);
      expect(Math.max(...list.map((line) => line.length))).toBeLessThan(56);
    }
    const good = [
      at({ decks: 1 }),
      at({ decks: 6 }),
      at({ decks: 1 }, true),
      at({ decks: 2 }, true),
    ];
    expect(good.map(goodCountText)).toEqual([
      'At this table, bet more from a running count of +1',
      'At this table, bet more from a true count of +2',
      'At this table, bet more from a running count of +3',
      'At this table, bet more from a true count of +5',
    ]);
  });

  test('says beforehand that one deck gets right bets noticed', () => {
    const said = DECKS.map((decks) => watchingText(at({ decks })));
    expect(said[0]).toContain(
      'With one deck, right bets jump often, and that can get you thrown out',
    );
    expect(new Set(said.slice(1)).size).toBe(1);
    expect(said[1]).not.toContain('one deck');
    expect(said[1]).toContain('gets you thrown out. You keep your chips');
    // At 6 to 5 a raise is rare there too.
    expect(watchingText(at({ decks: 1 }, true))).toBe(said[1]);
  });

  test('that’s still there says so, with what’s there, and whether there’s a hand going on', () => {
    const waits = { cash: dollars(4_875), isOver: false };
    expect(backText(USUAL_TABLE, waits)).toBe(
      'Your table is still there, with $4,875. Another one starts with $2,500.',
    );
    // In the middle of a hand nobody knows yet how much that will be.
    expect(backText(at({ smallestBet: dollars(5) }), { cash: null, isOver: false })).toBe(
      'Your table is still there, in the middle of a hand. Another one starts with $500.',
    );
    expect(backText(USUAL_TABLE, { ...waits, isOver: true })).toBe(
      'You’ve left your last table, with $4,875. Another one starts with $2,500.',
    );
  });

  test('is what somebody would leave behind by sitting down at another one', () => {
    const waits = { cash: dollars(4_875), isOver: false };
    expect(summaryText(USUAL_TABLE, waits)).toBe(
      'Las Vegas rules, four decks, two others at the table. You start with $2,500, and the $4,875 at your last table stays there.',
    );
    expect(summaryText(USUAL_TABLE, { ...waits, cash: null })).toBe(
      'Las Vegas rules, four decks, two others at the table. You start with $2,500, and what you have at your last table stays there.',
    );
    // Somebody who has nothing left there leaves nothing behind.
    expect(summaryText(USUAL_TABLE, { ...waits, cash: 0 })).toBe(summaryText(USUAL_TABLE));
  });
});

describe('the numbers in words', () => {
  test('never round up, and say what they’re based on', () => {
    expect(shareText({ right: 0, asked: 0 })).toBe('None yet');
    expect(shareText({ right: 2, asked: 2 })).toBe('100% of 2');
    expect(shareText({ right: 199, asked: 200 })).toBe('99% of 200');
    expect(shareText({ right: 0, asked: 3 })).toBe('0% of 3');
  });

  test('say which way the money went, and not only by a color', () => {
    expect([0, 1_250, -123_456].map(wonText)).toEqual(['Even', '+$12.50', '−$1,234.56']);
  });
});

test('nothing that’s said in one place is longer than two short sentences', () => {
  const said = [
    ...EVERY.flatMap((choice) => [
      summaryText(choice),
      summaryText(choice, { cash: dollars(100), isOver: false }),
      summaryText(choice, { cash: null, isOver: false }),
      backText(choice, { cash: dollars(100), isOver: true }),
      backText(choice, { cash: null, isOver: false }),
      watchingText(choice),
      costText(choice) ?? '',
    ]),
    ABOUT_NUMBERS,
    ABOUT_PLAYS,
    CLEARING.loses,
    DAMAGED,
    LEAVES_A_BET,
    NEWER,
    OVER_A_NEWER_ONE,
    PLAYED_OUT,
    TABLE_NOT_KEPT,
  ];
  for (const words of new Set(said)) {
    expect([words, sentencesIn(words).length <= 2]).toEqual([words, true]);
    const long = sentencesIn(words).filter((sentence) => wordsIn(sentence) > 17);
    expect(long).toEqual([]);
  }
});

test('whoever comes from the Story is told that the count decides on some plays here, and where it teaches them', () => {
  expect(ABOUT_PLAYS).toContain('insurance and four other plays');
  expect(TAUGHT_NUMBERS.plays).toHaveLength(4);
  const first = LEVELS.find(({ playsBy }) => playsBy !== 'chart')!.level;
  expect(ABOUT_PLAYS).toContain(`The Story teaches them at level ${first}.`);
  // Until that level was finished, it said "later".
  expect(first).toBeLessThanOrEqual(FINISHED_LEVEL);
});
