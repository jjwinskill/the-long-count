/**
 * What can differ from one table to the next. Everywhere, blackjack is checked for before anyone
 * plays, insurance is offered, a pair splits into at most four hands, aces split once and get one
 * card each, there's no surrender, and there's no largest bet.
 */
export interface Rules {
  readonly decks: 1 | 2 | 4 | 6;
  /** How far into the shoe the cut card goes, from 0 (shuffle after every round) to 1. */
  readonly dealtBeforeShuffle: number;
  readonly dealerHitsSoft17: boolean;
  readonly doubleOn: 'any-two-cards' | '10-or-11';
  readonly doubleAfterSplit: boolean;
  readonly blackjackPays: '3-to-2' | '6-to-5';
}

/** Where the cut card goes for each number of decks: decision 55, with six decks like four. */
export const DEALT_BEFORE_SHUFFLE: Readonly<Record<Rules['decks'], number>> = {
  1: 0.55,
  2: 0.65,
  4: 0.75,
  6: 0.75,
};

export const HOT_SPRINGS: Rules = {
  decks: 1,
  dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[1],
  dealerHitsSoft17: true,
  doubleOn: 'any-two-cards',
  doubleAfterSplit: true,
  blackjackPays: '3-to-2',
};

export const RENO: Rules = {
  decks: 2,
  dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[2],
  dealerHitsSoft17: true,
  doubleOn: '10-or-11',
  doubleAfterSplit: false,
  blackjackPays: '3-to-2',
};

export const LAS_VEGAS: Rules = {
  decks: 4,
  dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[4],
  dealerHitsSoft17: false,
  doubleOn: 'any-two-cards',
  doubleAfterSplit: true,
  blackjackPays: '3-to-2',
};
