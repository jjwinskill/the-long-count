import { describe, expect, test } from 'vitest';
import { act } from './act.ts';
import { decksOf, type Card } from './card.ts';
import { dollars } from './money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from './rules.ts';
import { cardsToShuffle, openTable, type Table } from './table.ts';
import { Game } from './testing/game.ts';
import { playAtRandom } from './testing/random-game.ts';
import { cards, stackedShoe } from './testing/stacked.ts';
import type { Play, TableEvent } from './events.ts';

// Every shoe is stacked, and `won` is in dollars. Bets are $10 unless a test says otherwise.

describe('blackjack', () => {
  test('pays 3 to 2, so $7.50 on a $5 bet', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A K'], dealer: '9 7', bets: [5] });
    expect(game.results).toEqual(['blackjack']);
    expect(game.won()).toBe(7.5);
  });

  test('pays only 6 to 5 at a table with that rule, so $6 on a $5 bet', () => {
    const rules = { ...LAS_VEGAS, blackjackPays: '6-to-5' } as const;
    const game = new Game(rules, { hands: ['A K'], dealer: '9 7', bets: [5] });
    expect(game.won()).toBe(6);
  });

  test('is a push when the dealer has it too', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A K'], dealer: 'Q A' });
    expect(game.results).toEqual(['push']);
    expect(game.won()).toBe(0);
  });

  test('is paid before the dealer draws, even to another 21', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A K', '10 10'], dealer: '6 5', next: 'J' });
    game.play('stand');
    expect(game.dealerShowed).toBe('6 5 J');
    expect(game.results).toEqual(['blackjack', 'lose']);
    expect([game.won(0), game.won(1)]).toEqual([15, -10]);
  });

  test('the dealer checks for it before anyone plays, and takes every other bet', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['K Q', '6 5'], dealer: 'J A' });
    expect(game.all('dealer-checked')).toHaveLength(1);
    expect(game.dealerShowed).toBe('J A');
    expect(game.all('turn-started')).toEqual([]);
    expect([game.won(0), game.won(1)]).toEqual([-10, -10]);
  });

  test('the dealer only checks under an ace or a ten', () => {
    const under = (dealer: string) =>
      new Game(HOT_SPRINGS, { hands: ['10 8'], dealer }).all('dealer-checked').length;
    expect(['K 7', '10 7', '9 A', '2 K'].map(under)).toEqual([1, 1, 0, 0]);
  });
});

describe('hit and stand', () => {
  test('the higher total wins, and the lower one loses', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9', '10 7'], dealer: '10 8' });
    game.play('stand', 'stand');
    expect(game.results).toEqual(['win', 'lose']);
    expect([game.won(0), game.won(1)]).toEqual([10, -10]);
  });

  test('equal totals push, and the bet comes back', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '9 9' });
    game.play('stand');
    expect(game.results).toEqual(['push']);
    expect(game.won()).toBe(0);
  });

  test('a hand can be hit until it stands', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['2 3'], dealer: '10 9', next: '4 5 6' });
    game.play('hit', 'hit', 'hit', 'stand');
    expect(game.dealtTo(0)).toBe('2 3 4 5 6');
    expect(game.results).toEqual(['win']);
  });

  test('a bust loses at once, before the next player and whatever the dealer does', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 6', '10 7'], dealer: '6 10', next: 'K Q' });
    game.play('hit');
    expect(game.events.slice(-3)).toMatchObject([
      { type: 'card-dealt', seat: 0, card: { rank: 'K' } },
      { type: 'settled', seat: 0, result: 'bust', net: dollars(-10) },
      { type: 'turn-started', seat: 1 },
    ]);
    game.play('stand');
    expect(game.dealerShowed).toBe('6 10 Q');
    expect(game.results).toEqual(['bust', 'win']);
  });

  test('a hand that reaches 21 is finished without being asked', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 6', '10 7'], dealer: '10 9', next: '5' });
    game.play('hit');
    expect(game.table.turn).toEqual({ seat: 1, hand: 0 });
    game.play('stand');
    expect(game.results).toEqual(['win', 'lose']);
  });
});

describe('doubling', () => {
  test('doubles the bet for exactly one more card', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['6 5', '10 7'], dealer: '10 8', next: '9' });
    game.play('double');
    expect(game.dealtTo(0)).toBe('6 5 9');
    expect(game.table.turn).toEqual({ seat: 1, hand: 0 });
    game.play('stand');
    expect(game.won(0)).toBe(20);
  });

  test('loses twice the bet, and a low card is not replaced', () => {
    const game = new Game(LAS_VEGAS, { hands: ['A 6'], dealer: '10 8', next: '5' });
    game.play('double');
    expect(game.dealtTo(0)).toBe('A 6 5');
    expect(game.won()).toBe(-20);
  });
});

describe('splitting', () => {
  test('makes two hands with a bet each, played one after the other', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['8 8'], dealer: '10 9', next: '3 K 2 7' });
    game.play('split');
    expect(game.table.seats[0]?.hands.map(({ cards }) => cards.length)).toEqual([2, 1]);
    game.play('hit');
    expect(game.table.turn).toEqual({ seat: 0, hand: 1 });
    game.play('hit', 'stand');
    expect([game.dealtTo(0, 0), game.dealtTo(0, 1)]).toEqual(['8 8 3 K', '2 7']);
    expect(game.results).toEqual(['win', 'lose']);
    expect(game.won()).toBe(0);
  });

  test('each hand wins or loses its own bet', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['8 8'], dealer: '10 7', next: 'K Q' });
    game.play('split', 'stand', 'stand');
    expect(game.results).toEqual(['win', 'win']);
    expect(game.won()).toBe(20);
  });

  test('goes up to four hands, and the new hand comes right after the one it came from', () => {
    // Four different tens, so that every hand can be told from the others while it waits its turn.
    const game = new Game(LAS_VEGAS, { hands: ['K 10'], dealer: '6 10', next: 'J 5 Q 6 7 8 5' });
    const hands = () =>
      game.table.seats[0]?.hands.map(({ cards }) => cards.map(({ rank }) => rank).join(' '));
    game.play('split', 'split');
    expect(hands()).toEqual(['K 5', 'J', '10']);
    game.play('stand', 'split');
    expect(hands()).toEqual(['K 5', 'J 6', 'Q', '10']);
    game.play('stand', 'stand');
    expect(hands()).toEqual(['K 5', 'J 6', 'Q 7', '10 8']);
    game.play('stand');
    expect(game.dealerShowed).toBe('6 10 5');
    expect(game.results).toEqual(['lose', 'lose', 'lose', 'lose']);
    expect(game.won()).toBe(-40);
  });

  test('two cards worth ten are a pair, whatever is printed on them', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['K 10'], dealer: '10 7', next: '9 8' });
    game.play('split', 'stand', 'stand');
    expect(game.won()).toBe(20);
  });

  test('split aces get one card each, and nothing more is asked', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A A'], dealer: '10 7', next: '5 9' });
    game.play('split');
    expect(game.all('card-dealt').slice(2)).toMatchObject([
      { hand: 0, card: { rank: '5' } },
      { hand: 1, card: { rank: '9' } },
    ]);
    expect(game.results).toEqual(['lose', 'win']);
  });

  test('an ace dealt to a split ace is not split again', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A A'], dealer: '10 7', next: 'A A' });
    game.play('split');
    expect(game.all('settled').map(({ hand, result }) => [hand, result])).toEqual([
      [0, 'lose'],
      [1, 'lose'],
    ]);
  });

  test('a two-card 21 after a split is not a blackjack, so it pays even money', () => {
    const aces = new Game(HOT_SPRINGS, { hands: ['A A'], dealer: '10 9', next: 'K Q' });
    aces.play('split');
    expect(aces.results).toEqual(['win', 'win']);
    expect(aces.won()).toBe(20);

    const tens = new Game(HOT_SPRINGS, { hands: ['K K'], dealer: '5 6', next: 'A A J' });
    tens.play('split');
    expect(tens.dealerShowed).toBe('5 6 J');
    expect(tens.results).toEqual(['push', 'push']);
  });

  test('a split hand can be doubled where the town allows it', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['8 8'], dealer: '10 9', next: '3 K 10' });
    game.play('split', 'double', 'stand');
    expect(game.won()).toBe(20 - 10);
  });
});

describe('the dealer', () => {
  test('hits soft 17 in Hot Springs and Reno', () => {
    for (const rules of [HOT_SPRINGS, RENO]) {
      const game = new Game(rules, { hands: ['10 8'], dealer: '6 A', next: '4' });
      game.play('stand');
      expect(game.dealerShowed).toBe('6 A 4');
      expect(game.results).toEqual(['lose']);
    }
  });

  test('stands on soft 17 on the Las Vegas Strip', () => {
    const game = new Game(LAS_VEGAS, { hands: ['10 8'], dealer: '6 A', next: '4' });
    game.play('stand');
    expect(game.dealerShowed).toBe('6 A');
    expect(game.results).toEqual(['win']);
  });

  test('stands on hard 17 and on soft 18, even where soft 17 is hit', () => {
    const hard = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '6 A', next: 'K 4' });
    hard.play('stand');
    expect(hard.dealerShowed).toBe('6 A K');
    const soft = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '7 A', next: '3' });
    soft.play('stand');
    expect(soft.dealerShowed).toBe('7 A');
  });

  test('draws to 17, and a dealer who busts pays every hand still standing', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 3', '9 9'], dealer: '10 2', next: '4 K' });
    game.play('stand', 'stand');
    expect(game.dealerShowed).toBe('10 2 4 K');
    expect([game.won(0), game.won(1)]).toEqual([10, 10]);
  });

  test('turns the face-down card over, but draws nothing, when nobody is left to beat', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['A K', '10 6'], dealer: '5 4', next: 'Q' });
    game.play('hit');
    expect(game.dealerShowed).toBe('5 4');
    expect(game.results).toEqual(['blackjack', 'bust']);
    expect(game.table.waitingFor).toBe('bets');
  });

  test('still draws when only one hand of a split is left', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['8 8'], dealer: '10 6', next: '6 K Q J' });
    game.play('split', 'hit', 'stand');
    expect(game.dealerShowed).toBe('10 6 J');
    expect(game.results).toEqual(['bust', 'win']);
  });
});

describe('insurance', () => {
  test('is offered to each player in turn when the dealer shows an ace, before the check', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9', '10 8'], dealer: 'A 7' });
    expect(game.table.waitingFor).toBe('insurance');
    game.insure(false);
    expect(game.all('dealer-checked')).toEqual([]);
    game.insure(false);
    expect(game.all('insurance-offered').map(({ seat }) => seat)).toEqual([0, 1]);
    expect(game.all('dealer-checked')).toHaveLength(1);
    expect(game.table.waitingFor).toBe('play');
  });

  test('is not offered against a ten', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: 'K 7' });
    expect(game.table.waitingFor).toBe('play');
  });

  test('wins 2 to 1, which covers the lost bet when the dealer has blackjack', () => {
    const setup = { hands: ['10 9', '10 8'], dealer: 'A K', bets: [5, 5] };
    const game = new Game(HOT_SPRINGS, setup).insure(true, false);
    expect(game.events.slice(-6)).toMatchObject([
      { type: 'dealer-checked' },
      { type: 'dealer-turned-over', card: { rank: 'K' } },
      { type: 'insurance-settled', seat: 0, net: dollars(5) },
      { type: 'settled', seat: 0, result: 'lose', net: dollars(-5) },
      { type: 'settled', seat: 1, result: 'lose', net: dollars(-5) },
      { type: 'round-over' },
    ]);
    expect([game.won(0), game.won(1)]).toEqual([0, -5]);
  });

  test('is lost when the dealer has no blackjack, and settled before anyone plays', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: 'A 7', bets: [5] }).insure(true);
    expect(game.events.slice(-4)).toMatchObject([
      { type: 'insurance-answered', insurance: dollars(2.5), cash: dollars(1000 - 7.5) },
      { type: 'dealer-checked' },
      { type: 'insurance-settled', net: dollars(-2.5), cash: dollars(1000 - 7.5) },
      { type: 'turn-started' },
    ]);
    game.play('stand');
    expect(game.won()).toBe(5 - 2.5);
  });

  test('on a blackjack comes to even money whether or not the dealer has one', () => {
    const won = (dealer: string) =>
      new Game(HOT_SPRINGS, { hands: ['A K'], dealer }).insure(true).won();
    expect(['A K', 'A 7'].map(won)).toEqual([10, 10]);
  });
});

describe('the shoe', () => {
  const twoRounds = { hands: ['10 9'], dealer: '10 7' };
  const again = (game: Game) => game.do({ type: 'bet', seat: 0, bet: dollars(10) });

  test('the first card is burned without saying what it was', () => {
    const game = new Game(HOT_SPRINGS, twoRounds);
    expect(game.events.slice(0, 2)).toEqual([
      { type: 'shuffled', cards: 52, cutAfter: 29, faceUp: [] },
      { type: 'burned' },
    ]);
    expect(game.table.shoe.length - game.table.next).toBe(52 - 1 - 4);
  });

  test('the next round carries on from the same shoe', () => {
    const game = new Game(HOT_SPRINGS, { ...twoRounds, next: '8 6 J 10' }).play('stand');
    again(game).do({ type: 'deal' });
    expect(game.dealtTo(0)).toBe('10 9 8 J');
    expect(game.all('shuffled')).toHaveLength(1);
  });

  test('once the cut card is out, the round is finished and then the cards are shuffled', () => {
    // 6 of 52 cards: the burn card, the four that are dealt, and the hit.
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 6 / 52 };
    const game = new Game(rules, { hands: ['5 4'], dealer: '10 6', next: '8 2 4' });
    expect(game.all('cut-card-out')).toEqual([]);
    game.play('hit');
    expect(game.events.at(-1)).toEqual({ type: 'cut-card-out' });
    game.play('hit', 'stand');
    expect(game.results).toEqual(['lose']);
    expect(game.table.waitingFor).toBe('shuffle');
    expect(again(game).try({ type: 'deal' })).toBe('shuffle-first');

    game.do({ type: 'shuffle', shoe: stackedShoe(1, ['2', '10', '9', '10', '8']) });
    expect(game.table.waitingFor).toBe('bets');
    game.do({ type: 'deal' });
    expect(game.table.dealer.cards).toMatchObject([{ rank: '9' }]);
  });

  test('the cut card can come out on any deal: to a player, to the dealer, or face down', () => {
    const lastBefore = (cards: number) => {
      const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: cards / 52 };
      const { events } = new Game(rules, twoRounds);
      return events[events.findIndex(({ type }) => type === 'cut-card-out') - 1]?.type;
    };
    expect([2, 3, 4, 5].map(lastBefore)).toEqual([
      'card-dealt',
      'dealer-dealt',
      'card-dealt',
      'dealer-dealt-face-down',
    ]);
  });

  test('a cut card at the very front means a shuffle after every round', () => {
    const game = new Game({ ...HOT_SPRINGS, dealtBeforeShuffle: 0 }, twoRounds).play('stand');
    expect(game.table.waitingFor).toBe('shuffle');
    game.do({ type: 'shuffle', shoe: stackedShoe(1, ['2', '10', '10', '9', '7']) });
    again(game).do({ type: 'deal' }).play('stand');
    expect(game.all('cut-card-out')).toHaveLength(2);
    expect(game.table.waitingFor).toBe('shuffle');
  });

  test('a shuffle asked for during a round comes right after it', () => {
    const game = new Game(HOT_SPRINGS, twoRounds).do({ type: 'call-shuffle' });
    expect(game.events.at(-1)).toEqual({ type: 'shuffle-called' });
    expect(game.table.waitingFor).toBe('play');
    game.play('stand');
    expect(game.table.waitingFor).toBe('shuffle');
  });

  test('a shuffle asked for between rounds comes before the next deal, and bets stay down', () => {
    const game = again(new Game(HOT_SPRINGS, twoRounds).play('stand'));
    game.do({ type: 'call-shuffle' });
    expect(game.table.waitingFor).toBe('shuffle');
    game.do({ type: 'shuffle', shoe: stackedShoe(1, []) }).do({ type: 'deal' });
    expect(game.all('round-started')).toHaveLength(2);
  });

  test('if it runs out in the middle of a round, the discard tray is shuffled to finish it', () => {
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 1 };
    const game = standUntilStuck(new Game(rules, twoRounds));
    for (let round = 0; round < 20 && game.table.waitingFor === 'bets'; round++) {
      standUntilStuck(again(game).do({ type: 'deal' }));
    }
    const { table } = game;
    expect([table.step, table.waitingFor]).toEqual(['dealing', 'shuffle']);
    expect(game.try({ type: 'stand', seat: 0 })).toBe('not-now');

    const start = game.events.findLastIndex(({ type }) => type === 'round-started');
    const out = game.events.slice(start).flatMap((event) => ('card' in event ? [event.card] : []));
    const tray = cardsToShuffle(table);
    expect(byName([...tray, ...out])).toEqual(byName(decksOf(1)));

    game.do({ type: 'shuffle', shoe: tray });
    const { faceUp, ...shuffled } = game.all('shuffled').at(-1)!;
    expect(shuffled).toEqual({ type: 'shuffled', cards: tray.length, cutAfter: 0 });
    expect(byName(faceUp)).toEqual(byName(out));
    expect(game.all('burned')).toHaveLength(1);
    standUntilStuck(game);
    // The round's own cards are all that's in the tray now, and a proper shuffle comes next.
    const { discards } = game.all('round-over').at(-1)!;
    expect(discards + table.shoe.length - table.next).toBe(52);
    expect(table.waitingFor).toBe('shuffle');
    expect(cardsToShuffle(table)).toHaveLength(52);
  });

  test('running out changes nothing about the round, wherever it happens', () => {
    const order = '8 10 6 8 3 2 3 9 K 5 4 7';
    const plays: Play[] = ['split', 'double', 'stand', 'hit', 'stand'];

    /** Plays that round with only this many of its cards left. The next shoe starts with the rest. */
    const playWith = (left: number) => {
      const setup = { hands: ['10 9', '10 8'], dealer: '10 7' };
      const game = new Game(HOT_SPRINGS, setup).play('stand', 'stand');
      const { table } = game;
      // The first round used 7 cards.
      table.shoe = [...table.shoe.slice(0, 7), ...cards(order).slice(0, left)];
      const start = game.events.length;
      const ranOutWhile: string[] = [];
      const shuffleIfNeeded = () => {
        if (table.waitingFor !== 'shuffle' || table.step === 'bets') return;
        ranOutWhile.push(table.step);
        const dealt = game.events.slice(start).filter(({ type }) => type.includes('dealt')).length;
        const shoe = [...cards(order).slice(dealt), ...decksOf(1)];
        game.do({ type: 'shuffle', shoe: shoe.slice(0, cardsToShuffle(table).length) });
      };
      again(game)
        .do({ type: 'bet', seat: 1, bet: dollars(10) })
        .do({ type: 'deal' });
      shuffleIfNeeded();
      for (const play of plays) {
        game.play(play);
        shuffleIfNeeded();
      }
      const events = game.events
        .slice(start)
        .filter(({ type }) => type !== 'shuffled' && type !== 'round-over')
        .map(brief);
      return { events, ranOutWhile: ranOutWhile[0] };
    };

    const { events } = playWith(12);
    expect(events.at(-1)).toBe('settled seat=1 hand=0 result=lose net=-1000 cash=100000');
    const steps = ['dealing', 'dealing', 'dealing', 'dealing', 'dealing', 'dealing'];
    steps.push('play', 'play', 'play', 'play', 'dealer', 'dealer');
    expect(steps.map((_, left) => playWith(left))).toEqual(
      steps.map((ranOutWhile) => ({ events, ranOutWhile })),
    );
  });
});

describe('seats', () => {
  test('all five can play, from the dealer’s left to right', () => {
    const hands = ['10 9', '10 8', 'K 8', '9 8', '10 7'];
    const game = new Game(HOT_SPRINGS, { hands, dealer: '7 J' });
    expect(game.all('card-dealt').map(({ seat }) => seat)).toEqual([0, 1, 2, 3, 4, 0, 1, 2, 3, 4]);
    game.play('stand', 'stand', 'stand', 'stand', 'stand');
    expect(game.all('turn-started').map(({ seat }) => seat)).toEqual([0, 1, 2, 3, 4]);
    expect(game.results).toEqual(['win', 'win', 'win', 'push', 'push']);
  });

  test('a player can sit down in the middle of a shoe, and another can leave', () => {
    const setup = { hands: ['10 9', '10 8'], dealer: '10 7', next: '5 6 9 J' };
    const game = new Game(HOT_SPRINGS, setup).play('stand', 'stand');
    game.do({ type: 'leave', seat: 0 });
    game.do({ type: 'sit', seat: 3, cash: dollars(200) });
    game.do({ type: 'bet', seat: 3, bet: dollars(25) }).do({ type: 'deal' });
    expect(game.events.slice(-9)).toMatchObject([
      { type: 'seat-emptied', seat: 0, cash: dollars(1010) },
      { type: 'seat-filled', seat: 3, cash: dollars(200) },
      { type: 'bet-placed', seat: 3, bet: dollars(25), cash: dollars(175) },
      { type: 'round-started' },
      { type: 'card-dealt', seat: 3, hand: 0, card: { rank: '5' } },
      { type: 'dealer-dealt', card: { rank: '6' } },
      { type: 'card-dealt', seat: 3, hand: 0, card: { rank: '9' } },
      { type: 'dealer-dealt-face-down' },
      { type: 'turn-started', seat: 3 },
    ]);
    expect(game.all('shuffled')).toHaveLength(1);
  });

  test('a seat without a bet sits the round out', () => {
    const setup = { hands: ['10 9', '10 8'], dealer: '10 7', next: 'A 5 9 6' };
    const game = new Game(HOT_SPRINGS, setup).play('stand', 'stand');
    game.do({ type: 'bet', seat: 1, bet: dollars(10) }).do({ type: 'deal' });
    game.play('stand');
    expect(game.dealtTo(0)).toBe('10 9');
    expect(game.dealtTo(1)).toBe('10 8 A 9');
    expect(game.won(0)).toBe(10);
  });

  test('a new bet replaces the old one, and 0 takes it back', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: '10 7', cash: 100 });
    game.play('stand');
    const bet = (amount: number) => game.do({ type: 'bet', seat: 0, bet: dollars(amount) });
    bet(110);
    bet(50);
    expect(game.all('bet-placed').at(-1)).toMatchObject({ bet: dollars(50), cash: dollars(60) });
    bet(0);
    expect(game.all('bet-placed').at(-1)).toMatchObject({ bet: 0, cash: dollars(110) });
    expect(game.try({ type: 'deal' })).toBe('no-bets');
  });

  test('leaving takes the bet along', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: '10 7' }).play('stand');
    game.do({ type: 'bet', seat: 0, bet: dollars(100) }).do({ type: 'leave', seat: 0 });
    expect(game.events.at(-1)).toEqual({ type: 'seat-emptied', seat: 0, cash: dollars(1010) });
    expect(game.table.seats[0]).toBeNull();
  });

  test('money can be added or taken away at any time, as for a stake or a tip', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 9'], dealer: '10 7' });
    game.do({ type: 'change-cash', seat: 0, change: dollars(-5) });
    expect(game.events.at(-1)).toEqual({
      type: 'cash-changed',
      seat: 0,
      change: dollars(-5),
      cash: dollars(985),
    });
    game.do({ type: 'change-cash', seat: 0, change: dollars(40) });
    expect(game.table.seats[0]?.cash).toBe(dollars(1025));
  });
});

describe('events', () => {
  test('one round, from start to finish, exactly as the screens will get it', () => {
    const game = new Game(LAS_VEGAS, { hands: ['8 8', '10 7'], dealer: 'A 5', next: '3 9 K 2 K' });
    game.insure(false, true).play('split', 'double', 'stand', 'stand');
    expect(game.events.map(brief)).toEqual([
      'shuffled cards=208 cutAfter=156',
      'burned',
      'seat-filled seat=0 cash=100000',
      'bet-placed seat=0 bet=1000 cash=99000',
      'seat-filled seat=1 cash=100000',
      'bet-placed seat=1 bet=1000 cash=99000',
      'round-started',
      'card-dealt seat=0 hand=0 card=8',
      'card-dealt seat=1 hand=0 card=10',
      'dealer-dealt card=A',
      'card-dealt seat=0 hand=0 card=8',
      'card-dealt seat=1 hand=0 card=7',
      'dealer-dealt-face-down',
      'insurance-offered seat=0',
      'insurance-answered seat=0 insurance=0 cash=99000',
      'insurance-offered seat=1',
      'insurance-answered seat=1 insurance=500 cash=98500',
      'dealer-checked',
      'insurance-settled seat=1 net=-500 cash=98500',
      'turn-started seat=0 hand=0',
      'played seat=0 hand=0 play=split bet=1000 cash=98000',
      'card-dealt seat=0 hand=0 card=3',
      'played seat=0 hand=0 play=double bet=2000 cash=97000',
      'card-dealt seat=0 hand=0 card=9',
      'turn-started seat=0 hand=1',
      'card-dealt seat=0 hand=1 card=K',
      'played seat=0 hand=1 play=stand bet=1000 cash=97000',
      'turn-started seat=1 hand=0',
      'played seat=1 hand=0 play=stand bet=1000 cash=98500',
      'dealer-turned-over card=5',
      'dealer-dealt card=2',
      'settled seat=0 hand=0 result=win net=2000 cash=101000',
      'settled seat=0 hand=1 result=push net=0 cash=102000',
      'settled seat=1 hand=0 result=lose net=-1000 cash=98500',
      'round-over discards=11',
    ]);
  });

  test('the rules are the same when nobody asks for the events', () => {
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 1 };
    const silent = openTable(rules, dollars(5));
    let other: Table | undefined;
    const { rounds } = playAtRandom({ rules, seed: 1927, actions: 1_500 }, ({ table, action }) => {
      act(silent, action);
      other = table;
    });
    expect(rounds).toBeGreaterThan(50);
    expect(silent).toEqual(other);
  });
});

/** Turns down insurance and stands on everything, until the round is over or the shoe is empty. */
function standUntilStuck(game: Game): Game {
  for (let turn = 0; turn < 10; turn++) {
    if (game.table.waitingFor === 'insurance') game.insure(false);
    else if (game.table.waitingFor === 'play') game.play('stand');
  }
  return game;
}

function byName(cards: readonly Card[]): string[] {
  return cards.map(({ rank, suit }) => rank + suit).sort();
}

/** An event on one line, with a card's rank and without the list of cards still on the table. */
function brief(event: TableEvent): string {
  const words = Object.entries(event).flatMap(([name, value]: [string, unknown]) => {
    if (name === 'type' || name === 'faceUp') return [];
    return [`${name}=${name === 'card' ? (value as Card).rank : String(value)}`];
  });
  return [event.type, ...words].join(' ');
}
