/** A hard total that's hit by the chart, but stands once the true count is high enough. */
export interface CountPlay {
  readonly total: number;
  /** What the dealer's card is worth. */
  readonly against: number;
  /** Stand when the true count is this or higher. */
  readonly from: number;
}

/**
 * The count-based plays, besides insurance. They're for a hard total of any number of cards, and
 * the same at every number of decks. Decision 57 chose them, from the published list in section 5
 * of docs/research/counting-math.md.
 */
export const COUNT_PLAYS: readonly CountPlay[] = [
  { total: 16, against: 10, from: 0 },
  { total: 15, against: 10, from: 4 },
  { total: 12, against: 3, from: 2 },
  { total: 12, against: 2, from: 3 },
];

/** Take insurance when the true count is this or higher, whatever the player is holding. */
export const INSURE_FROM = 3;

/** The count-based play for a hard total, whatever the count is right now. */
export function countPlayFor(total: number, against: number): CountPlay | undefined {
  return COUNT_PLAYS.find((play) => play.total === total && play.against === against);
}
