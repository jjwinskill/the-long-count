import type { Kind } from './recordings.ts';

/** What the player has set, each volume from 0 to 10. */
export interface Volumes extends Readonly<Record<Kind, number>> {
  readonly muted: boolean;
}

export const LOUDEST = 10;
export const USUAL_VOLUMES: Volumes = { muted: false, table: 7, room: 7, music: 7 };

/** Kept apart from the saved game, so that starting over doesn't bring the sound back. */
export const KEPT_AS = 'the-long-count.sound';

/** The part of the browser's storage that's needed here. */
export type Keeper = Pick<Storage, 'getItem' | 'setItem'>;

/** What was kept. Anything that's missing or damaged is as it usually is. */
export function readVolumes(keeper: Keeper | null): Volumes {
  let kept: unknown = null;
  try {
    kept = JSON.parse(keeper?.getItem(KEPT_AS) ?? 'null');
  } catch {
    // Storage that's blocked or damaged: the game works the same, and just doesn't remember.
  }
  const { muted, table, room, music } = (kept ?? {}) as Partial<Record<keyof Volumes, unknown>>;
  const volume = (value: unknown, usual: number) =>
    typeof value === 'number' && value >= 0 && value <= LOUDEST ? value : usual;
  return {
    muted: muted === true,
    table: volume(table, USUAL_VOLUMES.table),
    room: volume(room, USUAL_VOLUMES.room),
    music: volume(music, USUAL_VOLUMES.music),
  };
}

export function keepVolumes(keeper: Keeper | null, volumes: Volumes): void {
  try {
    keeper?.setItem(KEPT_AS, JSON.stringify(volumes));
  } catch {
    // As above.
  }
}

/** How much louder or softer that makes it. Ears hear a square as even steps. */
export function loudness(volume: number): number {
  return (volume / LOUDEST) ** 2;
}
