import type { Place } from '../progress/levels.ts';
import type { PlaceId } from '../story/art/places/index.ts';

/**
 * The picture for each place that's played at. The Strip's own is the street, so a casino there
 * borrows the biggest room there is.
 */
export const PICTURED: Readonly<Record<Place, PlaceId>> = {
  kitchen: 'kitchen',
  club: 'club',
  reno: 'reno',
  stripCasino: 'calloways',
  calloways: 'calloways',
};
