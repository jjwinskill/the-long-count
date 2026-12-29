import type { Scene } from './read.ts';

/** What Earl lends in a scene that `lends`, and what he's owed with that, as they're written. */
export interface Loan {
  stake: string;
  owed: string;
}

/** For looking at such a scene by itself, where nobody has played anything. */
export const SOME_LOAN: Loan = { stake: '$200', owed: '$400' };

/** The same scene with the amounts in it. A bookmark from the one is good for the other. */
export function withLoan(scene: Scene, { stake, owed }: Loan): Scene {
  if (!scene.lends) return scene;
  const filled = JSON.stringify(scene).replaceAll('{stake}', stake).replaceAll('{owed}', owed);
  return JSON.parse(filled) as Scene;
}
