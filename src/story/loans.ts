import type { Scene } from './read.ts';

/** What Earl lends in a scene that `lends`, and what he's owed with that, as they're written. */
export interface Loan {
  stake: string;
  owed: string;
  /** The dealer has just shuffled, so the count isn't what it was. It's zero. */
  shuffled: boolean;
}

/** For looking at such a scene by itself, where nobody has played anything. */
export const SOME_LOAN: Loan = { stake: '$200', owed: '$400', shuffled: false };

/**
 * The same scene with the amounts in it, and with what's true about the count. A bookmark from the
 * one is good for the other.
 */
export function withLoan(scene: Scene, { stake, owed, shuffled }: Loan): Scene {
  if (!scene.lends) return scene;
  const filled = JSON.stringify(scene).replaceAll('{stake}', stake).replaceAll('{owed}', owed);
  return JSON.parse(filled, (_, value: unknown) => {
    if (typeof value !== 'object' || value === null || !('shuffled' in value)) return value;
    const { shuffled: instead, ...line } = value;
    return shuffled ? { ...line, say: instead } : line;
  }) as Scene;
}
