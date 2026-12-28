import { hiLoValue } from './hi-lo.ts';
import type { Card } from '../engine/card.ts';
import type { TableEvent } from '../engine/events.ts';

/**
 * What someone who never misses a card knows about the shoe. It's plain data, so it's saved along
 * with the table. Only `follow` changes it.
 */
export interface Count {
  /** The running count. */
  running: number;
  /** How many cards are still in the shoe. */
  cardsLeft: number;
  /** Every card counted since the shuffle, in the order they were shown. */
  seen: Card[];
}

/** A count that hasn't started. The table's first shuffle starts it. */
export function newCount(): Count {
  return { running: 0, cardsLeft: 0, seen: [] };
}

/**
 * Keeps the count up with one more thing that happened at the table. Give it every event, in order.
 *
 * A screen that plays the events back at its own pace calls this as each one is shown, so that the
 * count on the screen always fits the cards on the screen.
 */
export function follow(count: Count, event: TableEvent): void {
  if (event.type === 'shuffled') {
    // Cards that are still out on the table aren't in the new shoe, so the new count includes them.
    count.running = 0;
    count.seen = [];
    count.cardsLeft = event.cards;
    for (const card of event.faceUp) see(count, card);
    return;
  }
  if (LEAVES_THE_SHOE.has(event.type)) count.cardsLeft -= 1;
  // The burn card and the face-down card leave the shoe without a `card`, so they aren't counted.
  if ('card' in event) see(count, event.card);
}

const LEAVES_THE_SHOE: ReadonlySet<TableEvent['type']> = new Set([
  'burned',
  'card-dealt',
  'dealer-dealt',
  'dealer-dealt-face-down',
]);

function see(count: Count, card: Card): void {
  count.running += hiLoValue(card.rank);
  count.seen.push(card);
}

export interface ReplayStep {
  card: Card;
  /** What this card added to the count. */
  value: -1 | 0 | 1;
  /** The running count once this card was out. */
  running: number;
}

/** The cards again, one at a time, with the running count beside each. For after a wrong answer. */
export function replay(seen: readonly Card[]): ReplayStep[] {
  let running = 0;
  return seen.map((card) => {
    const value = hiLoValue(card.rank);
    running += value;
    return { card, value, running };
  });
}
