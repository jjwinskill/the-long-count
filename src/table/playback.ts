import { beatFor, waitsForTap, type Pace } from './pace.ts';
import type { TableEvent } from '../engine/events.ts';

export interface Listener {
  /** The event starts to move: a card leaves the shoe, chips are picked up. */
  started?(event: TableEvent): void;
  /** It has got this far, from 0 to 1. Heard with every step while something moves. */
  moved?(event: TableEvent, part: number): void;
  /** The event is now on the screen: the card has landed face up. This is when to count it. */
  shown?(event: TableEvent): void;
  /** Everything that has happened at the table is on the screen. */
  caughtUp?(): void;
  /** At the slowest pace: nothing more happens until the player taps. Heard once for each wait. */
  waiting?(): void;
}

/**
 * Plays events back at the table's pace. The table itself is always ahead, because it plays on
 * until somebody has to decide something.
 *
 * Every event starts once and is shown once, in order. The pace can change at any moment, and
 * anything can be skipped, without losing or repeating one.
 */
export class Playback {
  pace: Pace;
  readonly #listeners = new Set<Listener>();
  #queue: TableEvent[] = [];
  #now: TableEvent | null = null;
  #before: TableEvent | null = null;
  #phase: 'wait' | 'move' | 'rest' = 'wait';
  /** Whether everyone has heard that it's waiting for a tap. */
  #saidWaiting = false;
  /** How much of this phase is done, from 0 to 1, so that a new pace can take over halfway. */
  #part = 0;

  constructor(pace: Pace) {
    this.pace = pace;
  }

  /** Returns a function that stops listening. */
  listen(listener: Listener): () => void {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  }

  add(events: readonly TableEvent[]): void {
    this.#queue.push(...events);
  }

  /** The event that's moving, and how far it has got, from 0 to 1. Null when nothing moves. */
  get moving(): { event: TableEvent; part: number } | null {
    return this.#now && this.#phase === 'move' ? { event: this.#now, part: this.#part } : null;
  }

  /** Whether everything that has happened is on the screen. */
  get isCaughtUp(): boolean {
    return this.#queue.length === 0 && (this.#now === null || this.#phase === 'rest');
  }

  /** Whether there's nothing left to wait for, not even the pause after the last event. */
  get isIdle(): boolean {
    return this.#queue.length === 0 && this.#now === null;
  }

  /** Whether nothing goes on until the player taps. */
  get isWaitingForTap(): boolean {
    if (this.pace !== 'tap') return false;
    if (this.#now && this.#phase !== 'wait') return false;
    const next = this.#now ?? this.#queue[0];
    return next !== undefined && waitsForTap(next, this.#before);
  }

  /** Lets time pass. */
  advance(milliseconds: number): void {
    let left = milliseconds;
    for (;;) {
      if (!this.#now && !this.#take()) return;
      if (this.isWaitingForTap) {
        if (this.#saidWaiting) return;
        this.#saidWaiting = true;
        for (const listener of [...this.#listeners]) listener.waiting?.();
        return;
      }
      const length = this.#length();
      const needed = (1 - this.#part) * length;
      if (left < needed) {
        this.#part += left / length;
        if (this.#phase === 'move') {
          for (const listener of [...this.#listeners]) listener.moved?.(this.#now!, this.#part);
        }
        return;
      }
      left -= needed;
      this.#next();
    }
  }

  /** Shows the next card at the slowest pace. If something is still moving, it lands at once. */
  tap(): void {
    if (this.#now && this.#phase === 'move') {
      this.#next();
    } else if (this.isWaitingForTap) {
      if (!this.#now) this.#take();
      this.#next();
    }
  }

  /** Shows everything that has happened so far, at once. */
  skip(): void {
    let left = this.#queue.length + (this.#now && this.#phase !== 'rest' ? 1 : 0);
    while (left > 0) {
      if (!this.#now) this.#take();
      if (this.#phase === 'move') left -= 1;
      this.#next();
    }
  }

  #take(): boolean {
    const next = this.#queue.shift();
    if (!next) return false;
    this.#now = next;
    this.#phase = 'wait';
    this.#part = 0;
    return true;
  }

  /** Ends this phase. Everything is up to date before anyone hears of it, so they can do anything. */
  #next(): void {
    const event = this.#now!;
    this.#part = 0;
    this.#saidWaiting = false;
    if (this.#phase === 'wait') {
      this.#phase = 'move';
      for (const listener of [...this.#listeners]) listener.started?.(event);
    } else if (this.#phase === 'move') {
      this.#phase = 'rest';
      this.#before = event;
      const last = this.#queue.length === 0;
      for (const listener of [...this.#listeners]) listener.shown?.(event);
      if (last && this.isCaughtUp)
        for (const listener of [...this.#listeners]) listener.caughtUp?.();
    } else {
      this.#now = null;
    }
  }

  #length(): number {
    // At the slowest pace, the tap is the pause.
    if (this.pace === 'tap' && this.#phase !== 'move') {
      const next = this.#phase === 'wait' ? this.#now! : this.#queue[0];
      if (next && waitsForTap(next, this.#before)) return 0;
    }
    return beatFor(this.#now!, this.pace)[this.#phase];
  }
}
