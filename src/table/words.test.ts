import { describe, expect, test } from 'vitest';
import { LAS_VEGAS } from '../engine/rules.ts';
import { Game, type Setup } from '../engine/testing/game.ts';
import type { Play } from '../engine/events.ts';
import { describe as describeTable } from './describe.ts';
import { nothingShown, show, type Shown } from './shown.ts';
import { betText, dealerText, handText } from './words.ts';

/** The screen once these cards have been played, just before they're cleared away. */
function shownAfter(setup: Setup, ...plays: Play[]): Shown {
  const { events } = new Game(LAS_VEGAS, setup).play(...plays);
  const shown = nothingShown();
  for (const event of events) if (event.type !== 'round-over') show(shown, event);
  return shown;
}

const words = ({ seats }: Shown) =>
  seats.flatMap((seat) => seat?.hands.map((hand) => `${handText(hand)}, ${betText(hand)}`) ?? []);

describe('what the labels say', () => {
  test('a soft hand has two totals until its player stands', () => {
    const setup = { hands: ['A 6', '10 2'], dealer: '6 10', next: '5' };
    expect(words(shownAfter(setup))).toEqual(['7/17, $10', '12, $10']);
    expect(words(shownAfter(setup, 'stand'))).toEqual(['17, $10', '12, $10']);
  });

  test('every way a hand can end has its own words, and says what it won or lost', () => {
    const shown = shownAfter(
      {
        hands: ['A K', '10 6', '10 9', '10 8', '10 7'],
        dealer: '10 8',
        next: 'K',
        bets: [5, 10, 25, 50, 1500],
        cash: 5000,
      },
      'hit',
      'stand',
      'stand',
      'stand',
    );
    expect(words(shown)).toEqual([
      'Blackjack, +$7.50',
      '26 Bust, −$10',
      '19 Win, +$25',
      '18 Push, $50',
      '17 Lose, −$1,500',
    ]);
    expect(dealerText(shown.dealer)).toBe('18');
  });

  test('a doubled bet is written as the two piles it lies in, where there is room for two', () => {
    const setup = { hands: ['6 5', '10 7'], dealer: '6 10', next: '6', bets: [260] };
    const { hands } = shownAfter(setup, 'double').seats[0]!;
    expect(betText(hands[0]!, true)).toBe('2 × $260');
    expect(betText(hands[0]!, false)).toBe('$520');
  });

  test('the dealer has no total until the face-down card is turned over', () => {
    const setup = { hands: ['10 8'], dealer: '6 10', next: 'K' };
    expect(dealerText(shownAfter(setup).dealer)).toBe('');
    expect(dealerText(shownAfter(setup, 'stand').dealer)).toBe('26 Bust');
  });
});

test('what each card counts is said too, when that aid is on', () => {
  const { events } = new Game(LAS_VEGAS, { hands: ['5 8'], dealer: 'A 10' });
  const shown = nothingShown();
  for (const event of events) show(shown, event);
  expect(describeTable(shown)[0]).toBe('Dealer: ace of spades, a face-down card');
  expect(describeTable(shown, true)).toEqual([
    'Dealer: ace of spades (−1), a face-down card',
    'Seat 1: 5 of spades (+1), 8 of spades (0); 13, insurance?; bet $10',
  ]);
});
