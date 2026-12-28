import { describe, expect, test } from 'vitest';
import { look, type TableView } from '../engine/look.ts';
import { HOT_SPRINGS, LAS_VEGAS } from '../engine/rules.ts';
import { Game } from '../engine/testing/game.ts';
import { playAtRandom } from '../engine/testing/random-game.ts';
import { nothingShown, show, shownFrom, type Shown } from './shown.ts';

/** What the screen and the table both know, in the same shape. */
function fromScreen({ seats, dealer, turn, discards, cardsLeft }: Shown) {
  return {
    discards,
    cardsLeft,
    turn,
    dealer: dealer.map(({ card }) => card),
    seats: seats.map(
      (seat) =>
        seat && {
          cash: seat.cash,
          insurance: seat.insurance,
          hands: seat.hands.map(({ cards, bet, doubled, result }) => ({
            cards: cards.map(({ card }) => card),
            bet,
            doubled,
            result,
          })),
        },
    ),
  };
}

function fromTable({ seats, dealer, turn, discards, cardsLeft }: TableView) {
  return {
    discards,
    cardsLeft,
    turn,
    dealer: dealer.faceDown ? [...dealer.cards, null] : dealer.cards,
    seats: seats.map(
      (seat) =>
        seat && {
          cash: seat.cash,
          insurance: seat.insurance ?? 0,
          hands: seat.hands.map(({ cards, bet, doubled, result }) => ({
            cards,
            bet,
            doubled,
            result,
          })),
        },
    ),
  };
}

describe('what the screen shows', () => {
  test('it always ends up the same as the table, in long games with no sense to them', () => {
    // One deck runs out in the middle of a round now and then, and four decks split a lot.
    for (const rules of [HOT_SPRINGS, LAS_VEGAS]) {
      const shown = nothingShown();
      const { problem, rounds } = playAtRandom(
        { rules, seed: 5, actions: 12_000 },
        ({ table, events }) => {
          for (const event of events) show(shown, event);
          const screen = JSON.stringify(fromScreen(shown));
          const real = JSON.stringify(fromTable(look(table)));
          return screen === real ? null : `the screen shows ${screen} but the table is ${real}`;
        },
      );
      expect(problem).toBeNull();
      expect(rounds).toBeGreaterThan(200);
    }
  });

  test('a table that was already in progress is shown as it is, and carries on from there', () => {
    const { table, events } = new Game(LAS_VEGAS, {
      hands: ['10 6', '8 8'],
      dealer: '6 10',
      next: '3 9 5 7',
    }).play('stand', 'split');
    const shown = shownFrom(look(table));
    expect(fromScreen(shown)).toEqual(fromTable(look(table)));
    expect(shown.dealer[1]?.card).toBeNull();
    const all = nothingShown();
    for (const event of events) show(all, event);
    expect(fromScreen(shown)).toEqual(fromScreen(all));
  });

  test('a card keeps its key when its hand is split, so that it can be followed there', () => {
    const { events } = new Game(LAS_VEGAS, { hands: ['8 8'], dealer: '6 10', next: '3 9' }).play(
      'split',
    );
    const split = events.findIndex((event) => event.type === 'played');
    const shown = nothingShown();
    for (const event of events.slice(0, split)) show(shown, event);
    const before = shown.seats[0]!.hands[0]!.cards.map(({ key }) => key);
    show(shown, events[split]!);
    const after = shown.seats[0]!.hands.map(({ cards }) => cards.map(({ key }) => key));
    expect(after).toEqual([[before[0]], [before[1]]]);
  });
});
