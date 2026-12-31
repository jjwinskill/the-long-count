import type { DeckResult } from './deck-clock.ts';
import type { Keeper } from './save.ts';

export const BEST_TIME_KEPT_AS = 'the-long-count.best-time';
/** For somebody who's trying out a level by its address. Nothing there touches what's the player's own. */
export const TRIAL_TIME_KEPT_AS = 'the-long-count.trial-best-time';

/** For whoever changes what's kept. Whatever this version doesn't know stays as it is. */
const VERSION = 1;

/** What came of a deck, next to the best one so far. */
export type Standing =
  /** The first right one there has been. */
  | 'first'
  | 'best'
  /** As fast as the best one, to a tenth of a second. */
  | 'same'
  | 'slower'
  /** A count was off, so its time isn't compared with anything. */
  | 'not right';

/**
 * The best time for one deck in this browser. It belongs to the browser and not to a saved game, so
 * starting over leaves it alone. Another page of the same game has its own, and `readAgain` joins
 * them. A best time is only ever replaced by a better one, whichever page that comes from.
 */
export class BestTime {
  readonly #keeper: Keeper | null;
  readonly #key: string;
  readonly #listeners = new Set<() => void>();
  /** In tenths of a second. */
  #best: number | null;
  #isKept = true;

  constructor(keeper: Keeper | null, key: string = BEST_TIME_KEPT_AS) {
    this.#keeper = keeper;
    this.#key = key;
    this.#best = this.#read();
  }

  /** Whether a change to the browser's storage was to this. `null` is somebody clearing everything. */
  isAt(key: string | null): boolean {
    return key === null || key === this.#key;
  }

  /** In tenths of a second, or null when there hasn't been one. */
  get best(): number | null {
    return this.#best;
  }

  /** Whether it will still be there after the page is closed. */
  get isKept(): boolean {
    return this.#isKept;
  }

  /** Somebody has counted down a deck. Says how that compares, and keeps it if it's the best. */
  offer({ tenths, right }: DeckResult): Standing {
    if (!right) return 'not right';
    // Another page may have a better one by now.
    this.readAgain();
    const before = this.#best;
    if (before !== null && tenths >= before) return tenths === before ? 'same' : 'slower';
    this.#best = tenths;
    this.#keep();
    this.#tell();
    return before === null ? 'first' : 'best';
  }

  /** Another page may have changed it. One that couldn't be kept here is still the player's. */
  readAgain(): void {
    const kept = this.#read();
    const mine = this.#isKept ? null : this.#best;
    const now = kept === null || mine === null ? (kept ?? mine) : Math.min(kept, mine);
    if (now === this.#best) return;
    this.#best = now;
    this.#tell();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  #keep(): void {
    const all = { ...this.#all(), version: VERSION, tenths: this.#best };
    try {
      if (!this.#keeper) throw new Error('There’s nowhere to keep it.');
      this.#keeper.setItem(this.#key, JSON.stringify(all));
      this.#isKept = true;
    } catch {
      this.#isKept = false;
    }
  }

  /** Nothing to go by if it's damaged, or can't be read. */
  #read(): number | null {
    const { tenths } = this.#all();
    return typeof tenths === 'number' && tenths > 0 && Number.isInteger(tenths) ? tenths : null;
  }

  #all(): Record<string, unknown> {
    try {
      const kept: unknown = JSON.parse(this.#keeper?.getItem(this.#key) ?? 'null');
      return typeof kept === 'object' && kept !== null ? (kept as Record<string, unknown>) : {};
    } catch {
      return {};
    }
  }

  #tell(): void {
    for (const listener of [...this.#listeners]) listener();
  }
}
