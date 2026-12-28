import { describe, expect, test } from 'vitest';
import { look } from './look.ts';
import { dollars } from './money.ts';
import { HOT_SPRINGS, LAS_VEGAS } from './rules.ts';
import { Game } from './testing/game.ts';

describe('what the players can see', () => {
  test('the table as it stands, with a card face down', () => {
    const game = new Game(LAS_VEGAS, { hands: ['8 8'], dealer: '6 K', next: '2' }).play('split');
    const waiting = { doubled: false, finished: false, result: null };
    expect(look(game.table)).toEqual({
      rules: LAS_VEGAS,
      smallestBet: dollars(5),
      step: 'play',
      waitingFor: 'play',
      turn: { seat: 0, hand: 0 },
      cardsLeft: 208 - 6,
      cardsBeforeCut: 156 - 6,
      discards: 1,
      shuffleDue: false,
      seats: [
        {
          cash: dollars(980),
          insurance: null,
          hands: [
            {
              ...waiting,
              cards: [
                { rank: '8', suit: '♠' },
                { rank: '2', suit: '♠' },
              ],
              bet: dollars(10),
              cardOwed: false,
            },
            {
              ...waiting,
              cards: [{ rank: '8', suit: '♥' }],
              bet: dollars(10),
              cardOwed: true,
            },
          ],
        },
        null,
        null,
        null,
        null,
      ],
      dealer: { cards: [{ rank: '6', suit: '♠' }], faceDown: true },
    });
  });

  test('the face-down card is in no event and no view until it is turned over', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 2', '10 8'], dealer: 'A 7', next: '3' });
    const seen = () => JSON.stringify([game.events, look(game.table)]);
    const card = JSON.stringify({ rank: '7', suit: '♠' });
    expect(JSON.stringify(game.table)).toContain(card);
    const peeks = [seen()];
    game.insure(false);
    peeks.push(seen());
    game.insure(true);
    peeks.push(seen());
    game.play('hit');
    peeks.push(seen());
    game.play('stand');
    peeks.push(seen());
    expect(peeks.map((peek) => peek.includes(card))).toEqual([false, false, false, false, false]);

    const before = game.events.length;
    game.play('stand');
    expect(game.events.slice(before).find((event) => 'card' in event)).toEqual({
      type: 'dealer-turned-over',
      card: { rank: '7', suit: '♠' },
    });
    expect(look(game.table).dealer.faceDown).toBe(false);
  });

  test('between rounds it is nobody’s turn, and the dealer has no cards', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: '10 7' }).play('stand');
    expect(look(game.table)).toMatchObject({
      step: 'bets',
      waitingFor: 'bets',
      turn: null,
      discards: 5,
      seats: [{ cash: dollars(1010), hands: [], insurance: null }, null, null, null, null],
      dealer: { cards: [], faceDown: false },
    });
  });

  test('the cut card gets closer as cards are dealt, until it is out', () => {
    const before = (dealtBeforeShuffle: number) => {
      const rules = { ...HOT_SPRINGS, dealtBeforeShuffle };
      return look(new Game(rules, { hands: ['10 9'], dealer: '10 7' }).table).cardsBeforeCut;
    };
    // The burn card and the first four are gone.
    expect([before(29 / 52), before(6 / 52), before(3 / 52)]).toEqual([24, 1, 0]);
  });

  test('a view is a picture, and stays as it was while the table plays on', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['5 4', '10 8'], dealer: '6 K', next: '2' });
    const view = look(game.table);
    const before = JSON.stringify(view);
    game.play('hit', 'stand');
    expect(JSON.stringify(look(game.table))).not.toBe(before);
    expect(JSON.stringify(view)).toBe(before);
  });
});
