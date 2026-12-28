import type { Rules } from './rules.ts';

/**
 * All money is a whole number of cents, so it never picks up rounding errors. Bets are whole
 * dollars, which is what keeps every payout exact: half a dollar is 50 cents, 3 to 2 on $1 is
 * $1.50, and 6 to 5 on $1 is $1.20. It stays exact up to about $90 trillion.
 */
export type Cents = number;

const CENTS_IN_A_DOLLAR = 100;

export function dollars(amount: number): Cents {
  return Math.round(amount * CENTS_IN_A_DOLLAR);
}

/** Whether this is an amount of money at all: whole cents, and not less than nothing. */
export function isAmount(amount: Cents): boolean {
  return Number.isSafeInteger(amount) && amount >= 0;
}

export function isWholeDollars(amount: Cents): boolean {
  return amount % CENTS_IN_A_DOLLAR === 0;
}

/** What a blackjack wins, on top of getting the bet back. */
export function blackjackWins(bet: Cents, pays: Rules['blackjackPays']): Cents {
  // Multiplying first keeps it in whole numbers all the way.
  return pays === '3-to-2' ? (bet * 3) / 2 : (bet * 6) / 5;
}

/** Insurance costs half the bet. */
export function insuranceCost(bet: Cents): Cents {
  return bet / 2;
}

/** Insurance wins 2 to 1, on top of getting its cost back. */
export function insuranceWins(insurance: Cents): Cents {
  return insurance * 2;
}
