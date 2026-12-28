import type { Sums } from './tasks.ts';

/**
 * A measured number. The truth is within `margin` of `value` 19 times out of 20, because the
 * margin is two standard errors.
 */
export interface Measured {
  value: number;
  margin: number;
}

/** What's added up, and what it's divided by: the money won for each round, for example. */
export interface Rate {
  of: (sums: Sums) => number;
  per: (sums: Sums) => number;
}

export const WON_PER_ROUND: Rate = { of: ({ won }) => won, per: ({ rounds }) => rounds };
export const BET_PER_ROUND: Rate = { of: ({ bet }) => bet, per: ({ rounds }) => rounds };
/** Below 0 when the house is ahead. */
export const WON_PER_BET: Rate = { of: ({ won }) => won, per: ({ bet }) => bet };

/**
 * One rate over all the chunks of a run. The margin comes from how much the chunks differ from
 * each other, so it holds even though rounds from the same shoe aren't independent.
 */
export function measure(chunks: readonly Sums[], rate: Rate): Measured {
  const { value, misses } = fit(chunks, rate);
  return { value, margin: marginOf(misses) };
}

/**
 * How much higher the first rate is than the second. Chunk for chunk they were dealt the same
 * shoes, so most of the luck cancels out, and the margin is smaller than for two separate runs.
 */
export function difference(chunks: readonly Sums[], others: readonly Sums[], rate: Rate): Measured {
  if (chunks.length !== others.length) throw new Error('Only runs with the same chunks compare');
  const one = fit(chunks, rate);
  const two = fit(others, rate);
  const misses = one.misses.map((miss, chunk) => miss - two.misses[chunk]!);
  return { value: one.value - two.value, margin: marginOf(misses) };
}

/** How many times as high the first rate is as the second, for runs dealt the same shoes. */
export function ratio(chunks: readonly Sums[], others: readonly Sums[], rate: Rate): Measured {
  if (chunks.length !== others.length) throw new Error('Only runs with the same chunks compare');
  const one = fit(chunks, rate);
  const two = fit(others, rate);
  const value = one.value / two.value;
  const misses = one.misses.map((miss, chunk) => (miss - value * two.misses[chunk]!) / two.value);
  return { value, margin: marginOf(misses) };
}

/** The rate, and how far each chunk was from it. */
function fit(chunks: readonly Sums[], { of, per }: Rate): { value: number; misses: number[] } {
  const value = sum(chunks.map(of)) / sum(chunks.map(per));
  const usual = sum(chunks.map(per)) / chunks.length;
  return { value, misses: chunks.map((chunk) => (of(chunk) - value * per(chunk)) / usual) };
}

function marginOf(misses: readonly number[]): number {
  const squares = sum(misses.map((miss) => miss * miss));
  return 2 * Math.sqrt(squares / (misses.length - 1) / misses.length);
}

/** How far one round's result usually is from the average. */
export function swing(chunks: readonly Sums[]): number {
  const rounds = sum(chunks.map((chunk) => chunk.rounds));
  const average = sum(chunks.map(({ won }) => won)) / rounds;
  return Math.sqrt(sum(chunks.map(({ squared }) => squared)) / rounds - average * average);
}

/** The share of tries that something happened in. */
export function share(times: number, tries: number): Measured {
  const value = times / tries;
  return { value, margin: 2 * Math.sqrt((value * (1 - value)) / tries) };
}

/**
 * How much more often something happened in the first list than in the second. Try for try they were
 * dealt the same shoes, so only the tries that came out differently add to the margin.
 */
export function shareDifference(first: readonly boolean[], second: readonly boolean[]): Measured {
  if (first.length !== second.length) throw new Error('Only runs with the same tries compare');
  const each = first.map((happened, one) => Number(happened) - Number(second[one]));
  const value = mean(each);
  const spread = Math.sqrt(mean(each.map((one) => (one - value) ** 2)));
  return { value, margin: (2 * spread) / Math.sqrt(each.length) };
}

/** The value that this share of the list is below. A half gives the middle one. */
export function quantile(values: readonly number[], part: number): number {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))]!;
}

export function sum(values: readonly number[]): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

export function mean(values: readonly number[]): number {
  return sum(values) / values.length;
}
