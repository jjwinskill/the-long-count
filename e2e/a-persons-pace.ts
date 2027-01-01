/**
 * What a person takes for each of these, in milliseconds: somebody who has practiced, and gets
 * everything right. `how-fast.ts` waits for this long on the real page, and `how-long.ts` only adds
 * it up.
 */
export const THINKS = {
  bet: 900,
  deal: 600,
  play: 2_000,
  insurance: 1_500,
  count: 3_000,
  enter: 1_200,
  /** A look at the tray, and dividing by it. Before every bet, and for a play that goes by it. */
  divide: 1_500,
  /** One more chip. */
  chip: 250,
  /** What the pit boss does, when it has changed. */
  pit: 1_500,
  /** Which lever to pull, and pulling it. */
  lever: 1_200,
  /** The end of one table, and the way to the next. */
  leave: 4_000,
};
