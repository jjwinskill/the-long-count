import { seededRandom } from '../../engine/shuffle.ts';
import type { Card } from '../../engine/card.ts';
import type { BestTime, Standing } from '../../progress/best-time.ts';
import type { Verdict } from '../../progress/count-check.ts';
import {
  deckToCount,
  giveCount,
  newRun,
  resultOf,
  turnOver,
  type DeckResult,
  type DeckRun,
} from '../../progress/deck-clock.ts';

/** Everything the page shows of a deck against the clock. */
export interface DeckView {
  /** Which deck this is since the page was opened, from 1. */
  number: number;
  /** Every card that's face up, in the order they were turned. The very last one comes with the end. */
  faceUp: readonly Card[];
  /** Whether the next press turns a card. */
  turns: boolean;
  /** Whether the clock is running. */
  runs: boolean;
  /** What the clock was at when it stopped the last time, in thousandths of a second. */
  spent: number;
  asks: DeckRun['asks'];
  /** The last answer, once it's been given, and whether its cards are being gone through again. */
  verdict: Verdict | null;
  looksAgain: boolean;
  /** The right count so far, for somebody who goes on from there. */
  running: number;
  /** The last deck was put away, because nobody was there to see it. */
  wasGone: boolean;
  end: { result: DeckResult; standing: Standing; before: number | null } | null;
}

/**
 * One deck after another against the clock. It has no page and no clock of its own: the time and
 * the order of the cards are handed in, so a test can count down a deck in no time.
 */
export class DeckGame {
  readonly #drawSeed: () => number;
  readonly #now: () => number;
  readonly #best: Pick<BestTime, 'best' | 'offer'>;
  readonly #listeners = new Set<() => void>();
  #number = 0;
  #run: DeckRun;
  #looksAgain = false;
  #wasGone = false;
  #end: DeckView['end'] = null;
  #view: DeckView;

  constructor(options: {
    /** Asked for anew for every deck. Never the same twice, or somebody could learn one by heart. */
    drawSeed: () => number;
    now: () => number;
    best: Pick<BestTime, 'best' | 'offer'>;
  }) {
    this.#drawSeed = options.drawSeed;
    this.#now = options.now;
    this.#best = options.best;
    this.#run = this.#shuffled();
    this.#view = this.#look();
  }

  get view(): DeckView {
    return this.#view;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  /** Turns the next card, and says whether there was one to turn. */
  turn(): boolean {
    if (this.#looksAgain || !turnOver(this.#run, this.#now())) return false;
    this.#wasGone = false;
    this.#publish();
    return true;
  }

  /** The count, as the player has it. */
  answer(count: number): void {
    if (this.#run.asks === null) return;
    giveCount(this.#run, count);
    this.#looksAgain = !this.#run.verdicts.at(-1)!.grade.right;
    const result = resultOf(this.#run);
    // Kept at this very moment, so that closing the page can't take it away.
    if (result) {
      const before = this.#best.best;
      this.#end = { result, before, standing: this.#best.offer(result) };
    }
    this.#publish();
  }

  /** The player has seen where the count slipped. */
  goOn(): void {
    this.#looksAgain = false;
    this.#publish();
  }

  /** Another deck. Its clock starts with its first card. */
  shuffle(): void {
    this.#another(false);
  }

  /**
   * Nobody can see the cards any more. The clock can't tell a phone call from a good look at the last
   * card, so while it runs the deck is put away. While it stands still, everything waits.
   */
  leave(): void {
    if (this.#run.since !== null) this.#another(true);
  }

  #another(wasGone: boolean): void {
    this.#run = this.#shuffled();
    this.#looksAgain = false;
    this.#end = null;
    this.#wasGone = wasGone;
    this.#publish();
  }

  #shuffled(): DeckRun {
    this.#number += 1;
    return newRun(deckToCount(seededRandom(this.#drawSeed())));
  }

  #publish(): void {
    this.#view = this.#look();
    for (const listener of [...this.#listeners]) listener();
  }

  #look(): DeckView {
    const { count, asks, since, spent, verdicts } = this.#run;
    const end = this.#looksAgain ? null : this.#end;
    return {
      number: this.#number,
      faceUp: end ? [...count.seen, end.result.last] : [...count.seen],
      turns: asks === null && !this.#looksAgain && !this.#end,
      runs: since !== null,
      spent,
      asks,
      verdict: verdicts.at(-1) ?? null,
      looksAgain: this.#looksAgain,
      running: count.running,
      wasGone: this.#wasGone,
      end,
    };
  }
}
