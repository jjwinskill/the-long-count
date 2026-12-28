import type { Rules } from '../engine/rules.ts';

/**
 * What a chart says about one hand against one dealer card, in the codes the published charts use:
 *
 * - `H` hit, `S` stand
 * - `Dh` double, or hit where doubling isn't allowed
 * - `Ds` double, or stand where doubling isn't allowed
 */
export type TotalCell = 'H' | 'S' | 'Dh' | 'Ds';

/** For a pair: `P` split, or `Ph` split only where a split hand can be doubled. */
export type PairCell = 'H' | 'S' | 'P' | 'Ph';

/** Ten cells for each hand, one for each dealer card: 2 to 10, then the ace. */
type Rows<Cell> = Readonly<Record<number, readonly Cell[]>>;

export interface Chart {
  /** By the hand's total, for hands without an ace that counts as 11. */
  readonly hard: Rows<TotalCell>;
  /** By the hand's total, for hands with one. */
  readonly soft: Rows<TotalCell>;
  /** By what one of the two cards is worth. Fives and tens have none: they play as 10 and 20. */
  readonly pair: Rows<PairCell>;
}

/**
 * The one chart the game teaches: 4 to 8 decks, dealer hits soft 17. Copied from Wizard of Odds and
 * checked against BlackjackInfo, which agrees on every cell. Links are in section 3 of
 * docs/research/counting-math.md. Nobody in this game can surrender, so where the published chart
 * says to, this has what it says to do otherwise.
 */
//                  2  3  4  5  6  7  8  9  10 A
const ALWAYS_HIT = 'H  H  H  H  H  H  H  H  H  H';
const NEVER_HIT = ' S  S  S  S  S  S  S  S  S  S';
const STIFF = '     S  S  S  S  S  H  H  H  H  H';
export const TAUGHT_CHART: Chart = {
  hard: {
    4: row(ALWAYS_HIT),
    5: row(ALWAYS_HIT),
    6: row(ALWAYS_HIT),
    7: row(ALWAYS_HIT),
    8: row(ALWAYS_HIT),
    9: row('        H  Dh Dh Dh Dh H  H  H  H  H'),
    10: row('       Dh Dh Dh Dh Dh Dh Dh Dh H  H'),
    11: row('       Dh Dh Dh Dh Dh Dh Dh Dh Dh Dh'),
    12: row('       H  H  S  S  S  H  H  H  H  H'),
    13: row(STIFF),
    14: row(STIFF),
    15: row(STIFF),
    16: row(STIFF),
    17: row(NEVER_HIT),
    18: row(NEVER_HIT),
    19: row(NEVER_HIT),
    20: row(NEVER_HIT),
  },
  soft: {
    // Two aces that can't be split. The published chart has this in its notes.
    12: row(ALWAYS_HIT),
    13: row('       H  H  H  Dh Dh H  H  H  H  H'),
    14: row('       H  H  H  Dh Dh H  H  H  H  H'),
    15: row('       H  H  Dh Dh Dh H  H  H  H  H'),
    16: row('       H  H  Dh Dh Dh H  H  H  H  H'),
    17: row('       H  Dh Dh Dh Dh H  H  H  H  H'),
    18: row('       Ds Ds Ds Ds Ds S  S  H  H  H'),
    19: row('       S  S  S  S  Ds S  S  S  S  S'),
    20: row(NEVER_HIT),
  },
  pair: {
    2: row('        Ph Ph P  P  P  P  H  H  H  H'),
    3: row('        Ph Ph P  P  P  P  H  H  H  H'),
    4: row('        H  H  H  Ph Ph H  H  H  H  H'),
    6: row('        Ph P  P  P  P  H  H  H  H  H'),
    7: row('        P  P  P  P  P  P  H  H  H  H'),
    8: row('        P  P  P  P  P  P  P  P  P  P'),
    9: row('        P  P  P  P  P  S  P  P  S  S'),
    11: row('       P  P  P  P  P  P  P  P  P  P'),
  },
};

function row<Cell extends TotalCell | PairCell>(cells: string): readonly Cell[] {
  return cells.trim().split(/ +/) as Cell[];
}

interface Change {
  /** The games this is for. Without `soft17` it's for both kinds of dealer. */
  decks: readonly Rules['decks'][];
  soft17?: 'hits' | 'stands';
  /** A row of the chart. */
  hand: `${keyof Chart} ${number}`;
  /** The dealer's cards, by what they're worth. */
  against: readonly number[];
  says: TotalCell | PairCell;
}

/**
 * Where the published chart for a game differs from the one the game teaches. The same two sources
 * agree on all of these, and they're listed in section 3 of docs/research/counting-math.md.
 */
const CHANGES: readonly Change[] = [
  { decks: [1], hand: 'hard 8', against: [5, 6], says: 'Dh' },
  { decks: [1, 2], hand: 'hard 9', against: [2], says: 'Dh' },
  { decks: [4, 6], soft17: 'stands', hand: 'hard 11', against: [11], says: 'H' },

  { decks: [1], hand: 'soft 13', against: [4], says: 'Dh' },
  { decks: [1], hand: 'soft 14', against: [4], says: 'Dh' },
  { decks: [2], soft17: 'hits', hand: 'soft 14', against: [4], says: 'Dh' },
  { decks: [1], hand: 'soft 17', against: [2], says: 'Dh' },
  { decks: [1], hand: 'soft 18', against: [2], says: 'S' },
  { decks: [2, 4, 6], soft17: 'stands', hand: 'soft 18', against: [2], says: 'S' },
  // At two decks the chart itself says to hit. The text below it says that standing does better
  // once soft 18s of three or more cards are included, so both have a source.
  { decks: [1, 2], soft17: 'stands', hand: 'soft 18', against: [11], says: 'S' },
  { decks: [2, 4, 6], soft17: 'stands', hand: 'soft 19', against: [6], says: 'S' },

  { decks: [1], hand: 'pair 2', against: [3], says: 'P' },
  { decks: [1], hand: 'pair 3', against: [8], says: 'Ph' },
  { decks: [1], hand: 'pair 4', against: [4], says: 'Ph' },
  { decks: [1, 2], hand: 'pair 6', against: [2], says: 'P' },
  { decks: [1, 2], hand: 'pair 6', against: [7], says: 'Ph' },
  { decks: [1, 2], hand: 'pair 7', against: [8], says: 'Ph' },
  { decks: [1], hand: 'pair 7', against: [10], says: 'S' },
  { decks: [1], soft17: 'hits', hand: 'pair 9', against: [11], says: 'Ph' },
];

function chartWithChanges(decks: Rules['decks'], soft17: 'hits' | 'stands'): Chart {
  const changes = CHANGES.filter(
    (change) => change.decks.includes(decks) && (change.soft17 ?? soft17) === soft17,
  );
  const changed = <Cell>(kind: keyof Chart, rows: Rows<Cell>): Rows<Cell> =>
    Object.fromEntries(
      Object.entries(rows).map(([value, cells]) => [
        value,
        cells.map((cell, column) => {
          const change = changes.find(
            ({ hand, against }) => hand === `${kind} ${value}` && against.includes(column + 2),
          );
          return change ? (change.says as Cell) : cell;
        }),
      ]),
    );
  return {
    hard: changed('hard', TAUGHT_CHART.hard),
    soft: changed('soft', TAUGHT_CHART.soft),
    pair: changed('pair', TAUGHT_CHART.pair),
  };
}

/** Made once each, because the simulator asks for them at every play. */
const HITS_SOFT_17: Readonly<Record<Rules['decks'], Chart>> = {
  1: chartWithChanges(1, 'hits'),
  2: chartWithChanges(2, 'hits'),
  4: TAUGHT_CHART,
  6: TAUGHT_CHART,
};
const STANDS_ON_SOFT_17: Readonly<Record<Rules['decks'], Chart>> = {
  1: chartWithChanges(1, 'stands'),
  2: chartWithChanges(2, 'stands'),
  4: chartWithChanges(4, 'stands'),
  6: chartWithChanges(6, 'stands'),
};

/** The published chart for exactly this many decks and this kind of dealer. */
export function exactChart(rules: Rules): Chart {
  return (rules.dealerHitsSoft17 ? HITS_SOFT_17 : STANDS_ON_SOFT_17)[rules.decks];
}
