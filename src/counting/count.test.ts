import { describe, expect, test } from 'vitest';
import { act } from '../engine/act.ts';
import { dollars } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../engine/rules.ts';
import { cardsToShuffle, openTable, type Table } from '../engine/table.ts';
import { Game } from '../engine/testing/game.ts';
import { playAtRandom } from '../engine/testing/random-game.ts';
import { cards, stackedShoe } from '../engine/testing/stacked.ts';
import { follow, newCount, replay, type Count } from './count.ts';
import { runningCount } from './hi-lo.ts';
import type { Rank } from '../engine/card.ts';
import type { TableEvent } from '../engine/events.ts';

function countOf(events: readonly TableEvent[]): Count {
  const count = newCount();
  for (const event of events) follow(count, event);
  return count;
}

describe('keeping the count', () => {
  test('moves with every card as it is shown, whoever it goes to', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['5 6', 'K 2'], dealer: '4 9', next: '7 3 A J' });
    game.play('hit', 'stand', 'hit', 'stand');
    const count = newCount();
    const steps = game.events.flatMap((event) => {
      const before = count.running;
      follow(count, event);
      if ('card' in event) return [`${event.card.rank} ${count.running}`];
      return count.running === before ? [] : [`${event.type} moved the count`];
    });
    expect(steps.join(', ')).toBe('5 1, K 0, 4 1, 6 2, 2 3, 7 3, 3 4, 9 4, A 3, J 2');
  });

  test('the face-down card is not counted until it is turned over', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '10 6', next: '9' });
    // Counting the 6 that's lying there would make it -1.
    expect(countOf(game.events).running).toBe(-2);
    game.play('stand');
    const turnedOver = game.events.findIndex(({ type }) => type === 'dealer-turned-over');
    expect(countOf(game.events.slice(0, turnedOver)).running).toBe(-2);
    expect(countOf(game.events.slice(0, turnedOver + 1)).running).toBe(-1);
  });

  test('a shuffle starts it again from 0', () => {
    const game = new Game(HOT_SPRINGS, { hands: ['10 8'], dealer: '10 7' }).play('stand');
    expect(countOf(game.events).running).toBe(-2);
    game.do({ type: 'call-shuffle' }).do({ type: 'shuffle', shoe: cardsToShuffle(game.table) });
    expect(countOf(game.events)).toEqual({ running: 0, cardsLeft: 51, seen: [] });
  });

  test('a shuffle in the middle of a round starts it from the cards on the table', () => {
    const count = countOf([
      { type: 'shuffled', cards: 52, cutAfter: 52, faceUp: [] },
      { type: 'card-dealt', seat: 0, hand: 0, card: cards('K')[0]! },
      { type: 'shuffled', cards: 40, cutAfter: 0, faceUp: cards('5 6 2 Q') },
    ]);
    expect(count).toEqual({ running: 2, cardsLeft: 40, seen: cards('5 6 2 Q') });
  });

  test('a finished shoe counts to minus the burn card, which nobody saw', () => {
    expect(['5', '8', 'K'].map((burned) => finishedShoe(burned as Rank))).toEqual([
      { running: -1, cardsLeft: 0 },
      { running: 0, cardsLeft: 0 },
      { running: 1, cardsLeft: 0 },
    ]);
  });

  test('always fits the cards nobody has seen yet, over a long run in every town', () => {
    for (const rules of [{ ...HOT_SPRINGS, dealtBeforeShuffle: 1 }, RENO, LAS_VEGAS]) {
      const count = newCount();
      const { rounds, problem } = playAtRandom({ rules, seed: 3, actions: 4000 }, (step) => {
        for (const event of step.events) follow(count, event);
        return problemWith(count, step.table);
      });
      expect(problem).toBeNull();
      expect(rounds).toBeGreaterThan(200);
    }
  });
});

/**
 * Whole decks add up to 0, so the cards that were seen and the ones that weren't always cancel out.
 * This adds up the ones that weren't, which no player could do, and compares.
 */
function problemWith(count: Count, table: Table): string | null {
  const unseen = table.shoe.slice(table.next);
  if (count.cardsLeft !== unseen.length) return `${count.cardsLeft} cards left`;
  // Only a whole shoe has a burn card.
  const burned = table.shoe.length === table.rules.decks * 52 ? table.shoe[0] : null;
  const hidden = [burned, table.dealer.faceDown].filter((card) => card != null);
  const should = -runningCount([...unseen, ...hidden].map(({ rank }) => rank));
  return count.running - should === 0 ? null : `a count of ${count.running}, not ${should}`;
}

/** Deals a whole deck to one player who always stands, then counts it. */
function finishedShoe(burned: Rank): Pick<Count, 'running' | 'cardsLeft'> {
  const table = openTable({ ...HOT_SPRINGS, dealtBeforeShuffle: 1 }, dollars(5));
  const events: TableEvent[] = [];
  act(table, { type: 'shuffle', shoe: stackedShoe(1, [burned]) }, events);
  act(table, { type: 'sit', seat: 0, cash: dollars(1000) }, events);
  for (let turn = 0; turn < 100 && table.waitingFor !== 'shuffle'; turn++) {
    if (table.waitingFor === 'bets') {
      act(table, { type: 'bet', seat: 0, bet: dollars(5) }, events);
      act(table, { type: 'deal' }, events);
    } else if (table.waitingFor === 'insurance') {
      act(table, { type: 'insure', seat: 0, take: false }, events);
    } else {
      act(table, { type: 'stand', seat: 0 }, events);
    }
  }
  const { running, cardsLeft } = countOf(events);
  return { running, cardsLeft };
}

describe('the replay after a wrong answer', () => {
  test('shows the cards in the order they came, with the count beside each', () => {
    const game = new Game(RENO, { hands: ['5 K', '8 3'], dealer: 'A 6', next: '10 J' });
    game.insure(false, false).play('stand', 'hit');
    const { seen, running } = countOf(game.events);
    const steps = replay(seen);
    expect(steps.map(({ card, value, running }) => [card.rank, value, running])).toEqual([
      ['5', 1, 1],
      ['8', 0, 1],
      ['A', -1, 0],
      ['K', -1, -1],
      ['3', 1, 0],
      ['10', -1, -1],
      ['6', 1, 0],
      ['J', -1, -1],
    ]);
    expect(steps.at(-1)?.running).toBe(running);
  });
});
