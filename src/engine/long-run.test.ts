import { describe, expect, test } from 'vitest';
import { act } from './act.ts';
import { decksOf, type Card } from './card.ts';
import { look } from './look.ts';
import { dollars } from './money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from './rules.ts';
import { openTable, type Table } from './table.ts';
import { playAtRandom, type Step } from './testing/random-game.ts';
import type { TableEvent } from './events.ts';

// Thousands of rounds from fixed seeds, checked after every single action. The players are random
// but never break a rule. With one deck dealt to the last card, the shoe often runs out mid-round.
const TO_THE_LAST_CARD = {
  ...HOT_SPRINGS,
  dealtBeforeShuffle: 1,
  blackjackPays: '6-to-5',
} as const;
const GAMES = [HOT_SPRINGS, RENO, LAS_VEGAS, TO_THE_LAST_CARD];
const SEED = 1964;

describe('over a long run', () => {
  test('money in equals money out, after every action', () => {
    const played = GAMES.map((rules) => {
      let broughtIn = 0;
      let won = 0;
      return playAtRandom({ rules, seed: SEED, actions: 40_000 }, ({ table, events }) => {
        for (const event of events) {
          if (event.type === 'seat-filled') broughtIn += event.cash;
          if (event.type === 'seat-emptied') broughtIn -= event.cash;
          if (event.type === 'cash-changed') broughtIn += event.change;
          if (event.type === 'settled' || event.type === 'insurance-settled') won += event.net;
        }
        if (playersMoney(table) + table.house !== broughtIn) return 'money appeared or vanished';
        if (playersMoney(table) !== broughtIn + won) return 'the events tell another story';
        const cash = table.seats.map((seat) => seat?.cash ?? 0);
        return cash.every((amount) => Number.isInteger(amount) && amount >= 0) ? null : 'bad cash';
      });
    });
    expect(played.map(({ problem }) => problem)).toEqual([null, null, null, null]);
    expect(Math.min(...played.map(({ rounds }) => rounds))).toBeGreaterThan(2_500);
  });

  test('every card is shown exactly once a shoe, except the burn card', () => {
    const played = GAMES.map((rules) => {
      const everyCard = names(decksOf(rules.decks));
      let shown: Card[] = [];
      let burned: Card[] = [];
      return playAtRandom({ rules, seed: SEED, actions: 8_000 }, ({ table, events }) => {
        for (const event of events) {
          if (event.type === 'shuffled') [shown, burned] = [[...event.faceUp], []];
          if (event.type === 'burned') burned = [table.shoe[0]!];
          if ('card' in event) shown.push(event.card);
        }
        if (events.at(-1)?.type !== 'round-over') return null;
        const all = names([...shown, ...burned, ...table.shoe.slice(table.next)]);
        if (all !== everyCard) return 'a card was missed or shown twice';
        const counted = look(table).cardsLeft + table.discards;
        return counted === 52 * rules.decks ? null : 'the discard tray is wrong';
      });
    });
    expect(played.map(({ problem }) => problem)).toEqual([null, null, null, null]);
    expect(Math.min(...played.map(({ rounds }) => rounds))).toBeGreaterThan(500);
  });

  test('no player ever sees a card before an event has shown it', () => {
    let shown = new Set<string>();
    let cardsSeen = 0;
    const { problem } = playAtRandom(
      { rules: HOT_SPRINGS, seed: SEED, actions: 10_000 },
      ({ table, events }) => {
        for (const event of events) {
          if (event.type === 'shuffled') shown = new Set(event.faceUp.map(name));
          if ('card' in event) shown.add(name(event.card));
        }
        const { seats, dealer } = look(table);
        const hands = [...seats.flatMap((seat) => seat?.hands ?? []), dealer];
        const inView = hands.flatMap(({ cards }) => cards);
        cardsSeen += inView.length;
        return inView.every((card) => shown.has(name(card))) ? null : 'a card was seen too early';
      },
    );
    expect(problem).toBeNull();
    expect(cardsSeen).toBeGreaterThan(10_000);
  });

  test('the same shoes and actions give the same events, even when saved and loaded each time', () => {
    const steps: Step[] = [];
    const rules = TO_THE_LAST_CARD;
    playAtRandom({ rules, seed: SEED, actions: 3_000 }, ({ table, action, events }) => {
      steps.push({ table, action, events });
    });
    const replay = (between: (table: Table) => Table) => {
      let table = openTable(rules, dollars(5));
      return steps.map(({ action }) => {
        const events: TableEvent[] = [];
        act(table, action, (event) => events.push(event));
        table = between(table);
        return events;
      });
    };
    const first = steps.map(({ events }) => events);
    expect(first.flat().length).toBeGreaterThan(3_000);
    expect(replay((table) => table)).toEqual(first);
    expect(replay(saveAndLoad)).toEqual(first);
  });
});

function saveAndLoad(table: Table): Table {
  return JSON.parse(JSON.stringify(table)) as Table;
}

/** Every chip in front of the players, including bets that aren't settled yet. */
function playersMoney(table: Table): number {
  let money = 0;
  for (const seat of table.seats) {
    if (!seat) continue;
    money += seat.cash + (seat.insurance ?? 0);
    for (const hand of seat.hands) if (hand.result === null) money += hand.bet;
  }
  return money;
}

function name({ rank, suit }: Card): string {
  return rank + suit;
}

function names(cards: Card[]): string {
  return cards.map(name).sort().join(' ');
}
