import type { Place } from '../../progress/levels.ts';

/** Out on the street, because there Earl can't set foot in a casino. */
const STRIP = ['broke-strip', 'broke-strip-again', 'broke-strip-more'] as const;

/**
 * Where Earl lends the player money, by where they went broke: the scene for the first time in a
 * try, and then two short ones in turn. In the kitchen it's only matchsticks, so there's none.
 */
export const BROKE: Readonly<Record<Place, readonly [string, string, string] | null>> = {
  kitchen: null,
  club: ['broke-club', 'broke-club-again', 'broke-club-more'],
  reno: ['broke-reno', 'broke-reno-again', 'broke-reno-more'],
  stripCasino: STRIP,
  calloways: STRIP,
};

/** Which one it is, for somebody who has been lent money this often in this try. */
export function brokeScene(place: Place, before: number): string | null {
  const scenes = BROKE[place];
  if (!scenes) return null;
  return before === 0 ? scenes[0] : scenes[1 + ((before - 1) % 2)]!;
}
