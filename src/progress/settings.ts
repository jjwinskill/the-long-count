import type { LevelPace } from './levels.ts';
import type { Keeper } from './save.ts';

/**
 * What the player has set for the whole game, whichever table they're at. It's kept apart from the
 * saved game, as the volumes are. So it's the same in the Story and in Free Play, starting over
 * leaves it alone, and changing it in Free Play can't touch the Story.
 */
export interface Settings {
  /** Null follows the computer's own setting. */
  reduceMotion: boolean | null;
  /** Whether a pit boss watches, wherever a table has one. */
  heat: boolean;
  /** Whether a dealer who likes to talk may. */
  talk: boolean;
  /** How fast the dealer goes in Free Play. In the Story it begins with the level's own speed. */
  pace: LevelPace;
  /** Whether right counts make the dealer in the Story go faster. */
  speedsUp: boolean;
}

export const USUAL_SETTINGS: Settings = {
  reduceMotion: null,
  heat: true,
  talk: true,
  pace: 'medium',
  speedsUp: true,
};

export const SETTINGS_KEPT_AS = 'the-long-count.settings';

/** For whoever changes what's kept. Whatever this version doesn't know stays as it is. */
const VERSION = 1;

const SPEEDS: readonly LevelPace[] = ['tap', 'slow', 'medium', 'brisk', 'full'];

/** What each may be. Anything else is damage, and that one is as it usually is. */
const MAY_BE: { [Name in keyof Settings]: (value: unknown) => boolean } = {
  reduceMotion: (value) => value === null || typeof value === 'boolean',
  heat: (value) => typeof value === 'boolean',
  talk: (value) => typeof value === 'boolean',
  pace: (value) => SPEEDS.some((pace) => pace === value),
  speedsUp: (value) => typeof value === 'boolean',
};
const NAMES = Object.keys(MAY_BE) as (keyof Settings)[];

/** The settings on one page. Another page of the same game has its own, and `readAgain` joins them. */
export class PlayerSettings {
  readonly #keeper: Keeper | null;
  readonly #listeners = new Set<() => void>();
  /** Only what the player has set, and whatever else was kept with it. */
  #set: Record<string, unknown>;
  #all: Settings;
  #isKept = true;

  constructor(keeper: Keeper | null) {
    this.#keeper = keeper;
    this.#set = this.#read() ?? {};
    this.#all = withUsual(this.#set);
  }

  /** The same object until something changes. */
  get all(): Settings {
    return this.#all;
  }

  /** Whether the last change will still be there after the page is closed. */
  get isKept(): boolean {
    return this.#isKept;
  }

  /** Whether the player has ever set this one. */
  has(name: keyof Settings): boolean {
    return name in this.#set && MAY_BE[name](this.#set[name]);
  }

  set(change: Partial<Settings>): void {
    // Another page may have set another one since, and that has to stay.
    this.#set = { ...(this.#read() ?? this.#set), version: VERSION, ...change };
    try {
      if (!this.#keeper) throw new Error('There’s nowhere to keep it.');
      this.#keeper.setItem(SETTINGS_KEPT_AS, JSON.stringify(this.#set));
      this.#isKept = true;
    } catch {
      this.#isKept = false;
    }
    this.#tell();
  }

  /** Another page has changed them. */
  readAgain(): void {
    this.#set = this.#read() ?? {};
    this.#tell();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Null when there's nothing to go by: nothing was kept, it's damaged, or it can't be read. */
  #read(): Record<string, unknown> | null {
    try {
      const kept: unknown = JSON.parse(this.#keeper?.getItem(SETTINGS_KEPT_AS) ?? 'null');
      return typeof kept === 'object' ? (kept as Record<string, unknown> | null) : null;
    } catch {
      return null;
    }
  }

  #tell(): void {
    const now = withUsual(this.#set);
    if (NAMES.some((name) => now[name] !== this.#all[name])) this.#all = now;
    for (const listener of [...this.#listeners]) listener();
  }
}

function withUsual(set: Record<string, unknown>): Settings {
  const known = NAMES.filter((name) => name in set && MAY_BE[name](set[name]));
  return { ...USUAL_SETTINGS, ...Object.fromEntries(known.map((name) => [name, set[name]])) };
}
