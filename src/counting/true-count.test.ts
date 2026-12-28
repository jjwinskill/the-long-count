import { describe, expect, test } from 'vitest';
import { HOT_SPRINGS } from '../engine/rules.ts';
import { openTable } from '../engine/table.ts';
import { Game } from '../engine/testing/game.ts';
import {
  cardsLeft,
  decksLeft,
  fairReadings,
  fairTrueCounts,
  trueCount,
  type Marks,
} from './true-count.ts';

/** Between rounds, when the shoe and the discard tray say the same. */
const between = (inShoe: number) => ({ inShoe, notInTray: inShoe });

describe('decks left', () => {
  test('are read to the nearest half deck, and halfway goes up', () => {
    // Half a deck is 26 cards, so 65 is halfway between 1 deck and 1½.
    expect([208, 104, 78, 66, 65, 64, 52, 39, 38].map(decksLeft)).toEqual([
      4, 2, 1.5, 1.5, 1.5, 1, 1, 1, 0.5,
    ]);
  });

  test('are never read as less than half a deck', () => {
    expect([13, 12, 1, 0].map(decksLeft)).toEqual([0.5, 0.5, 0.5, 0.5]);
  });
});

describe('the true count', () => {
  test('is the running count divided by the decks left', () => {
    expect([trueCount(9, 52), trueCount(8, 104), trueCount(6, 78), trueCount(-8, 208)]).toEqual([
      9, 4, 4, -2,
    ]);
  });

  test('is more than the running count when less than a deck is left', () => {
    expect([trueCount(3, 26), trueCount(3, 10), trueCount(-2, 26)]).toEqual([6, 6, -4]);
  });

  test('rounds down to a whole number above 0', () => {
    // 4½, 1½, and a quarter.
    expect([trueCount(9, 104), trueCount(3, 104), trueCount(1, 208)]).toEqual([4, 1, 0]);
  });

  test('rounds down below 0 too, away from 0: -1.5 becomes -2', () => {
    // -1½, -½, -¼, -4½, and -2, which is whole already.
    const negative = [
      trueCount(-3, 104),
      trueCount(-1, 104),
      trueCount(-1, 208),
      trueCount(-9, 104),
      trueCount(-4, 104),
    ];
    expect(negative).toEqual([-2, -1, -1, -5, -2]);
  });
});

describe('fair readings of the decks left', () => {
  const read = (marks: Marks, ...amounts: number[]) =>
    amounts.map((cards) => fairReadings(between(cards), marks));

  test('are the nearest half deck, and both when it is close to halfway', () => {
    // From 1 deck to 1½. The middle of that is 65 cards, and an eighth of a deck is 6½.
    expect(read('half', 52, 58, 59, 65, 71, 72, 78)).toEqual([
      [1],
      [1],
      [1, 1.5],
      [1, 1.5],
      [1, 1.5],
      [1.5],
      [1.5],
    ]);
  });

  test('can also be the nearest whole deck while whole decks are enough', () => {
    // From 1 deck to 2. The middle is 78 cards.
    expect(read('whole', 52, 71, 72, 78, 84, 85, 104)).toEqual([
      [1],
      [1, 1.5],
      [1, 1.5, 2],
      [1, 1.5, 2],
      [1, 1.5, 2],
      [1.5, 2],
      [2],
    ]);
  });

  test('are half a deck when hardly anything is left, or one deck while whole decks are enough', () => {
    expect([...read('half', 19, 1), ...read('whole', 19, 1)]).toEqual([
      [0.5],
      [0.5],
      [0.5, 1],
      [0.5, 1],
    ]);
  });

  test('in the middle of a round, can come from the shoe or from the discard tray', () => {
    // 1 deck in the shoe, and 26 cards on the table that aren't in the tray yet.
    expect(fairReadings({ inShoe: 52, notInTray: 78 }, 'half')).toEqual([1, 1.5]);
    expect(fairReadings({ inShoe: 58, notInTray: 71 }, 'half')).toEqual([1, 1.5]);
  });
});

describe('the cards left at a table', () => {
  test('leave out the face-down card, and the tray gets the cards after the round', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 8', '9 9'], dealer: '10 7' });
    // 1 burned, and 6 dealt.
    expect(cardsLeft(game.table)).toEqual({ inShoe: 45, notInTray: 51 });
    game.play('stand', 'stand');
    expect(cardsLeft(game.table)).toEqual({ inShoe: 45, notInTray: 45 });
  });

  test('are the ones in the shoe if new decks had to be opened in the middle of a round', () => {
    const table = { ...openTable(HOT_SPRINGS, 500), discards: 60 };
    table.shoe = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '10 7' }).table.shoe;
    table.next = 12;
    expect(cardsLeft(table)).toEqual({ inShoe: 40, notInTray: 40 });
  });
});

describe('fair true counts', () => {
  test('are only one number when only one reading is fair', () => {
    expect(fairTrueCounts(5, between(104), 'half')).toEqual({ low: 2, high: 2 });
    expect(fairTrueCounts(-5, between(104), 'half')).toEqual({ low: -3, high: -3 });
  });

  test('run from one reading’s answer to the other’s when two are fair', () => {
    // 1¼ decks: +6 is 6 with 1 deck, 4 with 1½, and 4.8 exactly.
    expect(fairTrueCounts(6, between(65), 'half')).toEqual({ low: 4, high: 6 });
    expect(fairTrueCounts(-6, between(65), 'half')).toEqual({ low: -6, high: -4 });
  });

  test('include the reading in whole decks while that is enough', () => {
    // 84 cards is about 1.6 decks: 1½ to the nearest half, and 1 or 2 in whole decks.
    expect(fairTrueCounts(6, between(84), 'half')).toEqual({ low: 3, high: 4 });
    expect(fairTrueCounts(6, between(84), 'whole')).toEqual({ low: 3, high: 6 });
  });

  test('include the answer from the exact number of cards, down to half a deck', () => {
    // 32 cards read as half a deck, which makes +8 into 16. Exactly, it's 8 x 52 / 32 = 13.
    expect(fairTrueCounts(8, between(32), 'half')).toEqual({ low: 13, high: 16 });
  });

  test('take less than half a deck as half a deck, exact or not', () => {
    expect(fairTrueCounts(3, between(8), 'half')).toEqual({ low: 6, high: 6 });
  });
});
