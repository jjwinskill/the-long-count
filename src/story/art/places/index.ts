import { alley } from './alley.tsx';
import { calloways } from './calloways.tsx';
import { club } from './club.tsx';
import { dark } from './dark.tsx';
import { kitchen, kitchenInApril, kitchenInLateMarch, kitchenInMidMarch } from './kitchen.tsx';
import { motel } from './motel.tsx';
import { reno } from './reno.tsx';
import { road } from './road.tsx';
import { strip } from './strip.tsx';
import type { Place } from './place.ts';

/** Everywhere a scene can happen. */
export const PLACES = {
  kitchen,
  kitchenInMidMarch,
  kitchenInLateMarch,
  kitchenInApril,
  alley,
  club,
  reno,
  motel,
  strip,
  calloways,
  road,
  dark,
} as const satisfies Record<string, Place>;

export type PlaceId = keyof typeof PLACES;
