import { points, type Card } from './card.ts';

/** The best total these cards make: aces count 11 where that fits, and 1 where it doesn't. */
export function total(cards: readonly Card[]): number {
  let sum = 0;
  let elevens = 0;
  for (const card of cards) {
    sum += points(card);
    if (card.rank === 'A') elevens += 1;
  }
  while (sum > 21 && elevens > 0) {
    sum -= 10;
    elevens -= 1;
  }
  return sum;
}

/** Whether an ace is counting as 11, so that one more card can't bust the hand. */
export function isSoft(cards: readonly Card[]): boolean {
  let lowest = 0;
  let hasAce = false;
  for (const card of cards) {
    if (card.rank === 'A') hasAce = true;
    lowest += card.rank === 'A' ? 1 : points(card);
  }
  return hasAce && lowest <= 11;
}
