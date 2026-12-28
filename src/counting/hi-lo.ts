/** A card's rank, as printed on the card. */
export type Rank = '2' | '3' | '4' | '5' | '6' | '7' | '8' | '9' | '10' | 'J' | 'Q' | 'K' | 'A';

const LOW: readonly Rank[] = ['2', '3', '4', '5', '6'];
const MIDDLE: readonly Rank[] = ['7', '8', '9'];

/** What one card adds to the count in Hi-Lo. Source: docs/research/counting-math.md. */
export function hiLoValue(rank: Rank): -1 | 0 | 1 {
  if (LOW.includes(rank)) return 1;
  if (MIDDLE.includes(rank)) return 0;
  return -1;
}

/** The running count after these cards, starting from 0 at the shuffle. */
export function runningCount(seen: readonly Rank[]): number {
  let count = 0;
  for (const rank of seen) count += hiLoValue(rank);
  return count;
}
