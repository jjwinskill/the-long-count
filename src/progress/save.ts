/** Somewhere to save. The browser's storage is one, and core code is only ever handed it. */
export interface Keeper {
  getItem(key: string): string | null;
  setItem(key: string, text: string): void;
}

/** Changes a game as one version saved it into a game as the next one does. */
export type Upgrade = (game: unknown) => unknown;

/**
 * One for each version there has been before this one, oldest first. When what's saved changes shape,
 * add one here that turns the old shape into the new. Never change one that has been released.
 * `testing/` has a real save from each version, and a test that they all still load.
 */
export const UPGRADES: readonly Upgrade[] = [
  // Version 1 had no lessons yet, so nobody had shown that they can do without one.
  (game) => ({ ...(game as object), known: [] }),
  // Version 2 had no streaks. And before level 4 there was one scene and then the lesson, where now
  // somebody counts a deck themselves after the scene, and there's a second one after that.
  (game) => {
    const old = game as { level: number; step: string; triesBefore: number; at: { part: number } };
    const isPast = old.at.part > 0 && old.triesBefore === 0;
    const moves = old.level === 4 && old.step === 'lesson' && isPast;
    return {
      ...old,
      at: { ...old.at, part: old.at.part + (moves ? 2 : 0) },
      streak: { inARow: 0, faster: 0, changed: null },
    };
  },
];

/** What came of looking for a saved game. */
export type Found<Game> =
  | { kind: 'game'; game: Game }
  | { kind: 'nothing' }
  /** Somebody or something has changed it, or it was cut short. */
  | { kind: 'damaged' }
  /** It's from a later version than this one, so the page is an old copy. */
  | { kind: 'newer' };

/** What came of saving. */
export type Kept =
  | 'kept'
  /** The game has been opened somewhere else since, and is played on there. Nothing was saved. */
  | 'taken'
  /** There's nowhere to save, or no room. */
  | 'not kept';

const NAME = 'the-long-count';

/**
 * One saved game. The first line says what version it is, who saved it last, and a sum of all that,
 * so that any damage shows. The rest is the game.
 */
export class SaveSlot<Game> {
  readonly #keeper: Keeper | null;
  readonly #key: string;
  readonly #me: string;
  readonly #upgrades: readonly Upgrade[];
  /** What's still there because there was no room for ours. Nobody is playing that until it changes. */
  #leftover: string | null = null;

  /**
   * `me` is a word of this page's own. The game belongs to whoever opened it last: if it's open in
   * two tabs, only one of them can save, and so nobody can go back to before a bet in the other.
   */
  constructor(
    keeper: Keeper | null,
    key: string,
    me: string,
    upgrades: readonly Upgrade[] = UPGRADES,
  ) {
    this.#keeper = keeper;
    this.#key = `${NAME}.${key}`;
    this.#me = me;
    this.#upgrades = upgrades;
  }

  /** Whether a change to the browser's storage was to this. */
  isAt(key: string | null): boolean {
    return key === this.#key;
  }

  /** Reads what's there, and changes nothing. */
  look(): Found<Game> {
    const text = this.#read();
    if (text === null) return { kind: 'nothing' };
    const version = this.#upgrades.length + 1;
    const saved = parse(text);
    if (!saved) return { kind: 'damaged' };
    if (sumOf(saved) !== saved.sum) return { kind: 'damaged' };
    if (saved.version > version) return { kind: 'newer' };
    try {
      let game: unknown = JSON.parse(saved.body);
      for (const upgrade of this.#upgrades.slice(saved.version - 1)) game = upgrade(game);
      return { kind: 'game', game: game as Game };
    } catch {
      return { kind: 'damaged' };
    }
  }

  /**
   * What to go on with. A game that this page couldn't save is newer than the one that's there,
   * unless somebody has played on with that somewhere else since. Only opening it isn't enough.
   */
  lookPast(unsaved: Game | null): Found<Game> {
    const isNewer = unsaved !== null && (!this.isTaken || this.#isAsItWas);
    return isNewer ? { kind: 'game', game: unsaved } : this.look();
  }

  /** Whether the game that's there is the one from when there was no room, whoever has it now. */
  get #isAsItWas(): boolean {
    const [now, then] = [this.#read(), this.#leftover].map((text) => text && parse(text)?.body);
    return now === then;
  }

  /** Saves a game that this page has just begun or taken over, whoever had the last one. */
  take(game: Game): Kept {
    const version = this.#upgrades.length + 1;
    const saved = { version, by: this.#me, body: JSON.stringify(game) };
    try {
      if (!this.#keeper) return 'not kept';
      const first = [NAME, version, saved.by, sumOf(saved)].join(' ');
      this.#keeper.setItem(this.#key, `${first}\n${saved.body}`);
      this.#leftover = null;
      return 'kept';
    } catch {
      this.#leftover = this.#read();
      return 'not kept';
    }
  }

  /** Saves it again, unless another page has taken it over. */
  keep(game: Game): Kept {
    return this.isTaken ? 'taken' : this.take(game);
  }

  /** Whether somebody else has it now. */
  get isTaken(): boolean {
    const text = this.#read();
    if (text === null || text === this.#leftover) return false;
    const by = parse(text)?.by;
    return by !== undefined && by !== this.#me;
  }

  #read(): string | null {
    try {
      return this.#keeper?.getItem(this.#key) ?? null;
    } catch {
      return null;
    }
  }
}

interface Saved {
  version: number;
  by: string;
  sum: string;
  body: string;
}

function parse(text: string): Saved | null {
  const [, version, by, sum, body] = FORM.exec(text) ?? [];
  if (!version || !by || !sum || body === undefined) return null;
  return { version: Number(version), by, sum, body };
}

const FORM = new RegExp(`^${NAME} ([1-9]\\d*) (\\S+) (\\w+)\\n([^]*)$`);

/** Any change to the text gives another sum (Fowler, Noll and Vo's FNV-1a), but for bad luck. */
function sumOf({ version, by, body }: Omit<Saved, 'sum'>): string {
  const text = [version, by, body].join(' ');
  let sum = 0x811c9dc5;
  for (let at = 0; at < text.length; at++) {
    sum = Math.imul(sum ^ text.charCodeAt(at), 0x01000193);
  }
  return `${(sum >>> 0).toString(36)}l${text.length}`;
}
