import { useSyncExternalStore } from 'react';
import { BestTime, BEST_TIME_KEPT_AS } from '../progress/best-time.ts';
import { storage } from './settings.ts';

/** The best time for one deck in this browser. There's one, whatever game is being played. */
export const bestTime = openBestTime();

function openBestTime(): BestTime {
  const made = new BestTime(storage());
  // Beaten in another tab. `null` is somebody clearing everything.
  window.addEventListener('storage', ({ key }) => {
    if (key === BEST_TIME_KEPT_AS || key === null) made.readAgain();
  });
  // This page may have been asleep while another one had a better one.
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) made.readAgain();
  });
  return made;
}

/** In tenths of a second, or null when there hasn't been one. */
export function useBestTime(): number | null {
  return useSyncExternalStore(bestTime.subscribe, () => bestTime.best);
}
