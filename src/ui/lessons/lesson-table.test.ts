import { describe, expect, test } from 'vitest';
import { hiLoValue } from '../../counting/hi-lo.ts';
import type { Card } from '../../engine/card.ts';
import { HOT_SPRINGS, RENO } from '../../engine/rules.ts';
import { cardsToShuffle, openTable } from '../../engine/table.ts';
import { describe as inWords } from '../../table/describe.ts';
import { show, shownFrom } from '../../table/shown.ts';
import { ranksIn } from '../game/playing.ts';
import { StandIn } from '../game/stand-in.ts';
import { cardsOf, inTheMiddle, LessonTable } from './lesson-table.ts';

/** A table to teach at, with what's on it in words. */
function open() {
  const stage = new StandIn('full');
  const table = new LessonTable({ rules: HOT_SPRINGS, smallestBet: 200 }, stage);
  const land = () => stage.playback.advance(60_000);
  const onIt = () => {
    const shown = shownFrom(stage.opened!);
    for (const event of stage.given) show(shown, event);
    // Suits say nothing here.
    return inWords(shown).map((line) => line.replaceAll(/ of \w+/g, ''));
  };
  return { stage, table, land, onIt };
}

describe('the rest of a hand', () => {
  test('goes by the chart, card after card, until there’s nothing more to do', () => {
    const { table, land, onIt } = open();
    // Always standing would stop at 14, and always hitting would bust.
    table.deal({ hand: '10 2', dealer: '10 7', next: '2 4 3' });
    table.play('hit');
    land();
    expect(onIt()).toEqual(['Dealer: 10, 7; 17', 'Seat 3: 10, 2, 2, 4; 18 Win; bet +$2']);
  });

  test('goes by the chart for every hand of a split, and after insurance', () => {
    const { table, land, onIt } = open();
    // The first hand is 11, which doubles. The second is 13, and stands against a 6.
    table.deal({ hand: '8 8', dealer: '6 10', next: '3 10 5 J' });
    table.play('split');
    land();
    expect(onIt()).toEqual([
      'Dealer: 6, 10, jack; 26 Bust',
      'Seat 3, hand 1: 8, 3, 10; 21 Win; bet +$4',
      'Seat 3, hand 2: 8, 5; 13 Win; bet +$2',
    ]);
    table.deal({ hand: '10 6', dealer: 'A 8', next: '3' });
    table.insure(false);
    land();
    expect(onIt()).toEqual(['Dealer: ace, 8; 19', 'Seat 3: 10, 6, 3; 19 Push; bet $2']);
  });
});

describe('somebody beside the player', () => {
  test('has cards of their own, goes first and plays by the chart', () => {
    const { table, land, onIt } = open();
    table.deal({ other: '10 5', hand: '10 9', dealer: '10 7', next: '4', plays: [] });
    table.play('stand');
    land();
    expect(onIt()).toEqual([
      'Dealer: 10, 7; 17',
      'Seat 2: 10, 5, 4; 19 Win; bet +$2',
      'Seat 3: 10, 9; 19 Win; bet +$2',
    ]);
    // They turn down insurance, and they're gone when there's nobody there the next time.
    table.deal({ other: 'K 8', hand: '10 9', dealer: 'A 7' });
    table.insure(false);
    land();
    expect(onIt()[1]).toBe('Seat 2: king, 8; 18 Push; bet $2');
    table.deal({ sameDeck: true, hand: '9 10', dealer: '7 10' });
    expect(table.table.seats[1]).toBeNull();
  });

  test('gets their cards in the order that anybody would be dealt them', () => {
    const deal = { other: '2 3', hand: '4 5', dealer: '6 7', next: '8 9' };
    expect(cardsOf(deal).join(' ')).toBe('2 4 6 3 5 7 8 9');
    expect(cardsOf({ hand: '4 5', dealer: '6 7' }).join(' ')).toBe('4 6 5 7');
  });
});

describe('a deck that goes on', () => {
  const second = { sameDeck: true, hand: 'Q 8', dealer: '9 K', plays: ['stand'] } as const;

  test('clears the last hand away, deals the next one from what’s left, and keeps the count', () => {
    const { table, land, onIt } = open();
    table.deal({ hand: '10 9', dealer: '6 5', plays: ['stand'], next: '6' }, [second]);
    land();
    expect([onIt()[0], table.running]).toEqual(['Dealer: 6, 5, 6; 17', 2]);
    table.deal(second);
    land();
    expect(onIt()).toEqual(['Dealer: 9, king; 19', 'Seat 3: queen, 8; 18 Lose; bet −$2']);
    expect(table.running).toBe(0);
    // Both hands and the burned card are gone from it.
    expect(table.table.next).toBe(10);
    table.shuffle();
    land();
    expect([onIt(), table.running, table.table.next]).toEqual([[], 0, 1]);
  });

  test('starts over with every new deck', () => {
    const { table, land } = open();
    table.deal({ hand: '10 9', dealer: '6 5', plays: ['stand'], next: '6' });
    land();
    table.deal({ hand: '2 3', dealer: '4 5' });
    land();
    // The 5 is face down.
    expect(table.running).toBe(3);
  });
});

test('the count is only of what has landed', () => {
  const { table, stage, land } = open();
  const [asTheyLeave, asTheyLand]: [number[], number[]] = [[], []];
  stage.listen({
    started: (event) => void ('card' in event && asTheyLeave.push(table.running)),
    shown: (event) => void ('card' in event && asTheyLand.push(table.running)),
  });
  table.deal({ hand: '5 6', dealer: '4 3' });
  expect(table.running).toBe(0);
  land();
  // The 3 is face down.
  expect([asTheyLeave, asTheyLand]).toEqual([
    [0, 1, 2],
    [1, 2, 3],
  ]);
});

test('a bet can be changed and taken back, and the next hand is played with it', () => {
  const { table, land, onIt } = open();
  const next = { sameDeck: true, hand: '10 9', dealer: '9 8', plays: ['stand'] } as const;
  table.deal({ hand: '10 9', dealer: '10 8', plays: ['stand'] }, [next]);
  land();
  expect(table.clear()).toBe(true);
  expect(table.bets).toBe(0);
  for (const bet of [400, 0, 1_000]) {
    table.bet(bet);
    land();
    expect([table.bets, onIt()]).toEqual([bet, bet > 0 ? [`Seat 3: bet $${bet / 100}`] : []]);
  }
  table.deal(next);
  land();
  expect(onIt()[1]).toContain('19 Win; bet +$10');
  table.clear();
  // There's nothing left to clear away.
  expect(table.clear()).toBe(false);
});

describe('a shoe that’s under way', () => {
  const RENO_BETS = { rules: RENO, smallestBet: 2_500 };
  const sitAt = () => {
    const stage = new StandIn('full');
    const table = new LessonTable(RENO_BETS, stage);
    const shown = () => {
      const now = shownFrom(stage.opened!);
      for (const event of stage.given) show(now, event);
      return now;
    };
    return { stage, table, shown, land: () => stage.playback.advance(60_000) };
  };
  const counted = (cards: readonly Card[]) =>
    cards.reduce((sum, { rank }) => sum + hiLoValue(rank), 0);

  test('has so many cards in the tray, and they really come to the count that’s said', () => {
    for (const cards of [1, 12, 26, 52, 57, 70]) {
      for (const count of cards === 1 ? [0] : [-6, -1, 0, 3, 7]) {
        const all = cardsToShuffle(openTable(RENO, 2_500));
        const shoe = inTheMiddle(all, ranksIn('10 6 10 7 K'), { cards, count });
        // The first was burned, and nobody has counted it.
        expect([cards, count, counted(shoe.slice(1, cards))]).toEqual([cards, count, count]);
        expect(shoe.slice(cards, cards + 5).map(({ rank }) => rank)).toEqual(
          ranksIn('10 6 10 7 K'),
        );
        const inOrder = (some: readonly Card[]) =>
          some.map((one) => one.rank + one.suit).toSorted();
        expect(inOrder(shoe)).toEqual(inOrder(all));
      }
    }
  });

  test('goes on from there: the count, the tray and what’s left all fit each other', () => {
    const { table, shown, land } = sitAt();
    table.deal({ hand: '10 6', dealer: '10 7', next: '5' }, [], { cards: 50, count: 4 });
    expect([table.running, shown().discards]).toEqual([4, 50]);
    land();
    // Two tens and a 6. The 7 is face down, and counts nothing anyway.
    expect([table.running, shown().discards, shown().cardsLeft]).toEqual([3, 50, 50]);
    expect(table.table.next).toBe(54);
    table.play('hit');
    land();
    // However far along the shoe is, there's time for the hands that are meant to come from it.
    expect([table.running, table.table.shuffleDue]).toEqual([4, false]);
  });

  test('can be one with nothing on the table, for somebody who bets or looks at the tray first', () => {
    const { table, shown, land } = sitAt();
    const coming = { sameDeck: true, hand: '10 6', dealer: 'Q 5', next: '9' } as const;
    table.open([coming], { cards: 52, count: 3 });
    expect([shown().discards, shown().dealer, table.running]).toEqual([52, [], 3]);
    table.bet(10_000);
    table.deal(coming);
    land();
    expect([shown().seats[2]!.hands[0]!.bet, table.running]).toEqual([10_000, 2]);
  });

  test('says so when no cards come to that count', () => {
    const all = cardsToShuffle(openTable(RENO, 2_500));
    expect(() => inTheMiddle(all, [], { cards: 4, count: 9 })).toThrow(
      'No 4 cards come to 9 here.',
    );
  });
});

describe('what somebody can do about a pit boss', () => {
  const sit = () => {
    const stage = new StandIn('full');
    const table = new LessonTable({ rules: RENO, smallestBet: 2_500 }, stage);
    const seats = () => {
      const now = shownFrom(stage.opened!);
      for (const event of stage.given) show(now, event);
      return now;
    };
    return { stage, table, seats, land: () => stage.playback.advance(60_000) };
  };

  test('takes a chip for the dealer, and nothing else', () => {
    const { table, seats, land } = sit();
    const before = seats().seats[2]!.cash;
    table.tip(2_500);
    land();
    expect(seats().seats[2]!.cash).toBe(before - 2_500);
  });

  test('lets the others play a hand without them, whose cards still count', () => {
    const { table, seats, land } = sit();
    const before = seats().seats[2]!.cash;
    table.deal({ other: '10 8', hand: '', dealer: '5 10', next: '9' }, [], {
      cards: 27,
      count: -4,
    });
    land();
    const { seats: all, dealer } = seats();
    expect([all[2]!.hands, all[2]!.cash, all[1]!.hands[0]!.cards.length]).toEqual([[], before, 2]);
    // Two tens, the 5, and nothing for the 8 and the 9.
    expect([dealer.length, table.running]).toEqual([3, -5]);
  });

  test('empties their chair, and clears away what’s on the table', () => {
    const { table, seats, land } = sit();
    table.deal({ other: '10 8', hand: '10 9', dealer: '10 7', plays: ['stand'] });
    land();
    table.leave();
    land();
    expect([seats().seats[2], seats().dealer]).toEqual([null, []]);
  });

  test('a hand can be cleared into the tray as soon as it’s over', () => {
    const { table, seats, land } = sit();
    const deal = { hand: '10 9', dealer: '10 7', plays: ['stand'] } as const;
    table.deal({ ...deal, clears: true }, [], { cards: 48, count: 0 });
    land();
    expect([seats().discards, seats().dealer]).toEqual([52, []]);
    // Only if it says so.
    table.deal(deal, [], { cards: 48, count: 0 });
    land();
    expect([seats().discards, seats().dealer.length]).toEqual([48, 2]);
  });
});
