import { useEffect, useSyncExternalStore } from 'react';
import { openSound } from '../audio/open.ts';
import type { PlaceName } from '../audio/recordings.ts';
import type { Volumes } from '../audio/volumes.ts';

/** The one that the whole game shares, so that a room carries on from a scene to the table. */
export const sound = openSound();

export function useVolumes(): Volumes {
  return useSyncExternalStore(sound.subscribe, () => sound.volumes);
}

/** Being here brings up this place's room and music. Leaving it for nowhere brings silence. */
export function usePlace(place: PlaceName | null): void {
  useEffect(() => sound.goTo(place), [place]);
}

/** Quiets everything for as long as `on`, for a reason of its own. */
export function useHold(reason: string, on: boolean): void {
  useEffect(() => {
    sound.hold(reason, on);
    return () => sound.hold(reason, false);
  }, [reason, on]);
}

export function toggleMute(): void {
  sound.set({ muted: !sound.volumes.muted });
}
