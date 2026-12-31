import { useSyncExternalStore } from 'react';
import { BestTime, TRIAL_TIME_KEPT_AS } from '../progress/best-time.ts';
import { storage } from './settings.ts';

/** The best time for one deck in this browser. There's one, whatever game is being played. */
export const bestTime = open(new BestTime(storage()));
/** The one for whoever tries out a level by its address. */
export const trialTime = open(new BestTime(storage(), TRIAL_TIME_KEPT_AS));

function open(made: BestTime): BestTime {
  // Beaten in another tab.
  window.addEventListener('storage', ({ key }) => {
    if (made.isAt(key)) made.readAgain();
  });
  // This page may have been asleep while another one had a better one.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) made.readAgain();
  });
  return made;
}

/** In tenths of a second, or null when there hasn't been one. */
export function useBestTime(time: BestTime): number | null {
  return useSyncExternalStore(time.subscribe, () => time.best);
}
