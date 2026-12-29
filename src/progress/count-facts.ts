import { HOT_SPRINGS, LAS_VEGAS, RENO, type Rules } from '../engine/rules.ts';

/**
 * What the hands in one town are like, by the count they're dealt from. The counts are 0 or lower,
 * then 1, 2, 3, 4 and 5, then 6 or higher: running counts in Hot Springs, and true counts after that.
 */
export interface CountFacts {
  rules: Rules;
  /** What one bet comes to, in halves of it, and in how many hands of 100. Below 0 for a loss. */
  results: readonly (readonly [halves: number, share: number])[];
  /** The player's edge at each count, in percent. */
  edges: readonly number[];
  /** From each count, how often the next hand is dealt from each of them, in percent. */
  next: readonly (readonly number[])[];
}

/**
 * Measured by the simulator, and copied from the table that `npm run simulate count-facts` puts in
 * docs/research/simulation-results.md. A test holds the two side by side.
 */
export const COUNT_FACTS: readonly CountFacts[] = [
  {
    rules: HOT_SPRINGS,
    results: [
      [-8, 0.03],
      [-6, 0.15],
      [-4, 4.17],
      [-2, 43.67],
      [0, 8.44],
      [2, 32.59],
      [3, 4.65],
      [4, 6.06],
      [6, 0.2],
      [8, 0.05],
      [10, 0.01],
    ],
    edges: [-0.86, 0.93, 1.78, 2.29, 2.89, 3.18, 4.14],
    next: [
      [74.5, 9, 6.8, 4.6, 2.7, 1.4, 1],
      [72.5, 8.4, 7.2, 5.3, 3.4, 1.9, 1.4],
      [67.5, 8.2, 7.9, 6.5, 4.6, 2.8, 2.5],
      [63.8, 7.4, 8, 7.3, 5.7, 3.9, 4],
      [62.1, 5.9, 7.2, 7.4, 6.5, 4.8, 6],
      [62.7, 4.1, 5.8, 6.8, 6.7, 5.6, 8.2],
      [67.9, 1.8, 3.2, 4.5, 5.4, 5.4, 11.8],
    ],
  },
  {
    rules: RENO,
    results: [
      [-6, 0.04],
      [-4, 3.15],
      [-2, 44.78],
      [0, 8.68],
      [2, 34.05],
      [3, 4.57],
      [4, 4.68],
      [6, 0.05],
      [8, 0.01],
    ],
    edges: [-1.54, -0.04, 0.43, 0.97, 1.1, 1.48, 2.43],
    next: [
      [79.8, 7, 7.1, 2.6, 2.1, 0.7, 0.8],
      [56, 10.2, 13, 7, 6.3, 3, 4.4],
      [43.5, 10, 14.6, 9, 9.3, 5, 8.6],
      [42.8, 7.7, 11.8, 8.9, 9.9, 6.1, 12.8],
      [37.6, 5.6, 9.9, 8.6, 10.8, 7.5, 20],
      [42.1, 4.3, 7, 7.2, 9.2, 7.3, 22.9],
      [48.8, 1.6, 3.1, 4, 5.8, 5.9, 30.9],
    ],
  },
  {
    rules: LAS_VEGAS,
    results: [
      [-10, 0.01],
      [-8, 0.05],
      [-6, 0.2],
      [-5, 0.02],
      [-4, 4.36],
      [-3, 0.31],
      [-2, 42.67],
      [-1, 0.07],
      [0, 8.85],
      [1, 0.19],
      [2, 32.35],
      [3, 4.53],
      [4, 6.07],
      [6, 0.24],
      [8, 0.07],
      [10, 0.01],
    ],
    edges: [-1.01, 0.48, 0.99, 1.5, 1.97, 2.37, 3.66],
    next: [
      [85.9, 8.3, 4, 1, 0.5, 0.2, 0.2],
      [43.6, 22.5, 20.1, 7.6, 4.1, 1.1, 1],
      [27.8, 16.4, 23.9, 14.1, 10.2, 3.7, 3.9],
      [22.5, 8.7, 19.3, 16, 16.8, 7.5, 9.1],
      [21.9, 4.4, 12.1, 12.7, 18.2, 10.9, 19.8],
      [28.9, 1.7, 6, 7.7, 14.9, 11.2, 29.7],
      [44.2, 0.4, 1.7, 2.4, 6.3, 5.8, 39.2],
    ],
  },
];
