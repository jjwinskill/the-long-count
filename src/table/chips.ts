import { dollars, type Cents } from '../engine/money.ts';

/** What a chip or coin is worth. The big ones are for the last casino, where bets start at $10,000. */
export const CHIPS = [
  dollars(100_000),
  dollars(25_000),
  dollars(5_000),
  dollars(1_000),
  dollars(500),
  dollars(100),
  dollars(25),
  dollars(5),
  dollars(1),
  // Coins, for blackjacks that pay part of a dollar.
  50,
  25,
  10,
  5,
  1,
] as const satisfies readonly Cents[];
export type Chip = (typeof CHIPS)[number];

/** The fewest chips that make exactly this much, the biggest first, as a dealer stacks them. */
export function chipsFor(amount: Cents): Chip[] {
  const pile: Chip[] = [];
  let left = amount;
  for (const chip of CHIPS) {
    while (left >= chip && pile.length < MOST_CHIPS) {
      pile.push(chip);
      left -= chip;
    }
  }
  return pile;
}

/** Past this, a pile is only a blur. There's no largest bet, so there has to be an end somewhere. */
const MOST_CHIPS = 60;
