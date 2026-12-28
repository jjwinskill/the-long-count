import type { Rank } from '../engine/card.ts';

const VALUES: Readonly<Record<Rank, -1 | 0 | 1>> = {
  '2': 1,
  '3': 1,
  '4': 1,
  '5': 1,
  '6': 1,
  '7': 0,
  '8': 0,
  '9': 0,
  '10': -1,
  J: -1,
  Q: -1,
  K: -1,
  A: -1,
};

/** What one card adds to the count in Hi-Lo. Source: docs/research/counting-math.md. */
export function hiLoValue(rank: Rank): -1 | 0 | 1 {
  return VALUES[rank];
}

/** The running count after these cards, starting from 0 at the shuffle. */
export function runningCount(seen: readonly Rank[]): number {
  let count = 0;
  for (const rank of seen) count += hiLoValue(rank);
  return count;
}
