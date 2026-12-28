import { describe, expect, test } from 'vitest';
import { act } from './act.ts';
import { dollars } from './money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from './rules.ts';
import { openTable } from './table.ts';
import { Game } from './testing/game.ts';
import { whyNot, type Action } from './why-not.ts';
import type { Play } from './events.ts';

/**
 * Asks whether something is allowed, as a button would, and then tries it. Says why it was refused.
 * `Game.try` checks that a refusal changed nothing.
 */
function refusal(game: Game, action: Action): string {
  const said = whyNot(game.table, action);
  const refused = game.try(action);
  return refused === said ? (refused ?? 'allowed') : `${refused}, but whyNot said ${said}`;
}

const deal = (hands: string[], dealer = '9 7', cash = 1000) =>
  new Game(HOT_SPRINGS, { hands, dealer, cash });
const between = (cash = 1000) => deal(['10 9'], '10 7', cash).play('stand');
const bet = (amount: number, seat = 0): Action => ({ type: 'bet', seat, bet: dollars(amount) });

describe('doubling', () => {
  const double = (rules: Rules, hand: string) =>
    refusal(new Game(rules, { hands: [hand], dealer: '9 7' }), { type: 'double', seat: 0 });

  test('Reno allows it on 10 and 11', () => {
    const hands = ['6 4', '8 2', '5 5', '6 5', '9 2'];
    expect(hands.map((hand) => double(RENO, hand))).toEqual(hands.map(() => 'allowed'));
  });

  test('Reno refuses it on anything else, soft hands included', () => {
    const hands = ['5 4', '5 3', '10 2', 'A 9', 'A 8', 'A A'];
    expect(hands.map((hand) => double(RENO, hand))).toEqual(hands.map(() => 'only-on-10-or-11'));
  });

  test('Reno refuses it after a split, even on 10 and 11', () => {
    const setup = { hands: ['8 8'], dealer: '9 7', next: '3 2' };
    const game = new Game(RENO, setup).play('split');
    expect(refusal(game, { type: 'double', seat: 0 })).toBe('not-after-a-split');
    game.play('stand');
    expect(refusal(game, { type: 'double', seat: 0 })).toBe('not-after-a-split');
  });

  test('Hot Springs and Las Vegas allow any first two cards', () => {
    const hands = ['5 4', '10 2', 'A 9', 'A A', '10 10'];
    for (const rules of [HOT_SPRINGS, LAS_VEGAS]) {
      expect(hands.map((hand) => double(rules, hand))).toEqual(hands.map(() => 'allowed'));
    }
  });

  test('nobody can double on three cards', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['4 3'], dealer: '9 7', next: '3' }).play('hit');
    expect(refusal(game, { type: 'double', seat: 0 })).toBe('only-on-two-cards');
  });

  test('it takes enough cash for a second bet, to the dollar', () => {
    const withCash = (cash: number) =>
      refusal(deal(['6 5'], '9 7', cash), { type: 'double', seat: 0 });
    expect([withCash(19), withCash(20)]).toEqual(['not-enough-cash', 'allowed']);
  });
});

describe('splitting', () => {
  test('takes two cards of the same worth', () => {
    const split = (hand: string) => refusal(deal([hand]), { type: 'split', seat: 0 });
    expect(['8 7', 'Q 9', '6 6', 'J K'].map(split)).toEqual([
      'not-a-pair',
      'not-a-pair',
      'allowed',
      'allowed',
    ]);
  });

  test('stops at four hands', () => {
    const setup = { hands: ['8 8'], dealer: '9 7', next: '8 8 8' };
    const game = new Game(LAS_VEGAS, setup).play('split', 'split', 'split');
    expect(game.table.seats[0]?.hands).toHaveLength(4);
    expect(refusal(game, { type: 'split', seat: 0 })).toBe('no-more-splits');
  });

  test('is only for the first two cards', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['4 4'], dealer: '9 7', next: '4' }).play('hit');
    expect(refusal(game, { type: 'split', seat: 0 })).toBe('only-on-two-cards');
  });

  test('it takes enough cash for a second bet, to the dollar', () => {
    const withCash = (cash: number) =>
      refusal(deal(['8 8'], '9 7', cash), { type: 'split', seat: 0 });
    expect([withCash(19), withCash(20)]).toEqual(['not-enough-cash', 'allowed']);
  });
});

describe('taking turns', () => {
  test('only the player whose turn it is can play', () => {
    const game = deal(['10 6', '10 7']);
    const plays: Play[] = ['hit', 'stand', 'double', 'split'];
    expect(plays.map((type) => refusal(game, { type, seat: 1 }))).toEqual(
      plays.map(() => 'not-your-turn'),
    );
    expect(refusal(game, { type: 'stand', seat: 0 })).toBe('allowed');
    expect(refusal(game, { type: 'stand', seat: 0 })).toBe('not-your-turn');
  });

  test('nobody can play between rounds, or before insurance is settled', () => {
    expect(refusal(between(), { type: 'hit', seat: 0 })).toBe('not-now');
    expect(refusal(deal(['10 6'], 'A 7'), { type: 'hit', seat: 0 })).toBe('not-now');
  });

  test('insurance can only be answered when it is offered, by the player who is asked', () => {
    expect(refusal(deal(['10 6'], 'K 7'), { type: 'insure', seat: 0, take: true })).toBe('not-now');
    const game = deal(['10 6', '10 7'], 'A 7');
    expect(refusal(game, { type: 'insure', seat: 1, take: true })).toBe('not-your-turn');
  });

  test('insurance takes half a bet in cash, and turning it down takes nothing', () => {
    const insure = (cash: number, take: boolean) =>
      refusal(deal(['10 6'], 'A 7', cash), { type: 'insure', seat: 0, take });
    expect([insure(14, true), insure(15, true), insure(10, false)]).toEqual([
      'not-enough-cash',
      'allowed',
      'allowed',
    ]);
  });
});

describe('betting', () => {
  test('takes whole dollars, from the smallest bet up to all the cash there is', () => {
    const refused = [4, 5.5, -5, NaN, 111].map((amount) => refusal(between(100), bet(amount)));
    expect(refused).toEqual([
      'below-smallest-bet',
      'not-whole-dollars',
      'not-an-amount',
      'not-an-amount',
      'not-enough-cash',
    ]);
    expect([5, 7, 110, 0].map((amount) => refusal(between(100), bet(amount)))).toEqual([
      'allowed',
      'allowed',
      'allowed',
      'allowed',
    ]);
  });

  test('has no largest bet', () => {
    expect(refusal(between(1e9), bet(1e9))).toBe('allowed');
  });

  test('a bet can be changed using the chips already in it', () => {
    const game = between(100).do(bet(110));
    expect([refusal(game, bet(111)), refusal(game, bet(109))]).toEqual([
      'not-enough-cash',
      'allowed',
    ]);
  });

  test('is closed during a round, and to empty seats', () => {
    expect(refusal(deal(['10 6']), bet(10))).toBe('round-in-progress');
    expect(refusal(between(), bet(10, 1))).toBe('seat-empty');
  });
});

describe('dealing', () => {
  test('needs a bet, and a fresh shoe if one is due', () => {
    expect(refusal(between(), { type: 'deal' })).toBe('no-bets');
    const due = between().do(bet(10)).do({ type: 'call-shuffle' });
    expect(refusal(due, { type: 'deal' })).toBe('shuffle-first');
    const opened = openTable(HOT_SPRINGS, dollars(5));
    expect(act(opened, { type: 'deal' })).toBe('shuffle-first');
    expect(opened).toEqual(openTable(HOT_SPRINGS, dollars(5)));
  });

  test('waits for the round to end', () => {
    expect(refusal(deal(['10 6']), { type: 'deal' })).toBe('round-in-progress');
  });
});

describe('shuffling', () => {
  test('is refused until it is due', () => {
    const { shoe } = between().table;
    expect(refusal(between(), { type: 'shuffle', shoe })).toBe('no-shuffle-due');
    expect(refusal(deal(['10 6']), { type: 'shuffle', shoe })).toBe('no-shuffle-due');
  });

  test('takes exactly the cards that belong to the table', () => {
    const game = between().do({ type: 'call-shuffle' });
    const { shoe } = game.table;
    expect(refusal(game, { type: 'shuffle', shoe: shoe.slice(1) })).toBe('wrong-number-of-cards');
    expect(refusal(game, { type: 'shuffle', shoe })).toBe('allowed');
  });
});

describe('seats and cash', () => {
  const sit = (seat: number, cash = 100): Action => ({ type: 'sit', seat, cash: dollars(cash) });

  test('there are five seats, and one player to each', () => {
    const seats = [-1, 0, 1, 4, 5].map((seat) => refusal(between(), sit(seat)));
    expect(seats).toEqual(['no-such-seat', 'seat-taken', 'allowed', 'allowed', 'no-such-seat']);
  });

  test('players come and go between rounds only', () => {
    const game = deal(['10 6']);
    expect(refusal(game, sit(1))).toBe('round-in-progress');
    expect(refusal(game, { type: 'leave', seat: 0 })).toBe('round-in-progress');
    expect(refusal(between(), { type: 'leave', seat: 1 })).toBe('seat-empty');
  });

  test('nobody sits down with less than nothing', () => {
    expect([refusal(between(), sit(1, -1)), refusal(between(), sit(1, 0))]).toEqual([
      'not-an-amount',
      'allowed',
    ]);
  });

  test('cash can be taken down to nothing, but not below', () => {
    const change = (amount: number, seat = 0) =>
      refusal(between(100), { type: 'change-cash', seat, change: dollars(amount) });
    expect([change(-110), change(-111), change(NaN), change(5, 1)]).toEqual([
      'allowed',
      'not-enough-cash',
      'not-an-amount',
      'seat-empty',
    ]);
  });
});
