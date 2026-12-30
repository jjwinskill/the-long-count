import type { Rules } from '../engine/rules.ts';

/**
 * What it costs when a blackjack pays 6 to 5 and not 3 to 2: how many smallest bets in 100 hands,
 * for somebody who always bets the smallest. Measured by the simulator, and beside the published
 * figures in docs/research/simulation-results.md, "Six to five". A test holds them together.
 */
const COSTS: Readonly<Record<Rules['decks'], number>> = { 1: 1.384, 2: 1.368, 4: 1.361, 6: 1.358 };

export function sixToFiveCosts(decks: Rules['decks']): number {
  return COSTS[decks];
}
