import type { Kept, SaveSlot } from '../../progress/save.ts';

/**
 * Something that's being played on this page, and saved after everything that happens. Whoever
 * opened it last has it: as soon as another page has taken it over, nothing here changes any more.
 */
export class KeptGame<Game> {
  static #count = 0;
  /** Another one has another number, even for the same game. */
  readonly id = (KeptGame.#count += 1);
  /** Only to be changed inside `change`, or by a table that then calls `keep`. */
  protected readonly game: Game;
  readonly #slot: SaveSlot<Game>;
  readonly #listeners = new Set<() => void>();
  #kept: Kept;
  /** Goes up with every change, because the game itself stays the same object. */
  #changes = 0;

  /** From here on the game belongs to this page. */
  constructor(slot: SaveSlot<Game>, game: Game) {
    this.#slot = slot;
    this.game = game;
    this.#kept = slot.take(game);
  }

  /** What came of saving it the last time. */
  get kept(): Kept {
    return this.#kept;
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };

  readonly changes = (): number => this.#changes;

  /** Another page may have taken the game over in the meantime. */
  look(): void {
    if (this.#kept === 'taken' || !this.#slot.isTaken) return;
    this.#kept = 'taken';
    this.tell();
  }

  protected change(change: (game: Game) => void): void {
    // Whoever has the game now may be somewhere else entirely by this time.
    this.look();
    if (this.#kept === 'taken') return;
    change(this.game);
    this.keep();
    this.tell();
  }

  protected keep(): void {
    const before = this.#kept;
    this.#kept = this.#slot.keep(this.game);
    if (this.#kept !== before) this.tell();
  }

  protected tell(): void {
    this.#changes += 1;
    for (const listener of [...this.#listeners]) listener();
  }
}
