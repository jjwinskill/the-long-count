import { describe, expect, test } from 'vitest';
import { SaveSlot, UPGRADES, type Keeper, type Upgrade } from './save.ts';

/** Storage that's only a list, with the texts in it to look at. */
class Memory implements Keeper {
  readonly texts = new Map<string, string>();
  getItem(key: string): string | null {
    return this.texts.get(key) ?? null;
  }
  setItem(key: string, text: string): void {
    this.texts.set(key, text);
  }
}

interface Game {
  cash: number;
  name: string;
}
const GAME: Game = { cash: 12_345, name: 'Zoë “Lucky” 🎲\nLopez' };

function slot(keeper: Keeper | null, me = 'tab1', upgrades?: readonly Upgrade[]) {
  return new SaveSlot<Game>(keeper, 'game', me, upgrades);
}

describe('a saved game', () => {
  test('comes back exactly as it was, and there’s none before the first', () => {
    const memory = new Memory();
    expect(slot(memory).look()).toEqual({ kind: 'nothing' });
    expect(slot(memory).take(GAME)).toBe('kept');
    expect(slot(memory, 'tab2').look()).toEqual({ kind: 'game', game: GAME });
  });

  test('has a place of its own for each slot, beside the settings for the sound', () => {
    const memory = new Memory();
    memory.setItem('the-long-count.sound', 'as it was');
    slot(memory).take(GAME);
    new SaveSlot<Game>(memory, 'trial', 'tab1').take({ ...GAME, cash: 1 });
    expect([...memory.texts.keys()].toSorted()).toEqual([
      'the-long-count.game',
      'the-long-count.sound',
      'the-long-count.trial',
    ]);
    expect(memory.getItem('the-long-count.sound')).toBe('as it was');
    expect(slot(memory).look()).toEqual({ kind: 'game', game: GAME });
    const places = ['the-long-count.game', 'the-long-count.trial', null];
    expect(places.map((key) => slot(memory).isAt(key))).toEqual([true, false, false]);
  });
});

describe('a damaged save', () => {
  test('is never taken for a game, whatever happened to it', () => {
    const memory = new Memory();
    slot(memory).take(GAME);
    const [text] = [...memory.texts.values()];
    const damaged = [
      '',
      'null',
      '{}',
      '{"cash":12345}',
      text!.slice(0, -1),
      text!.slice(0, 40),
      text!.slice(1),
      `${text} `,
      ` ${text}`,
      text!.replace('12345', '99999'),
      text!.replace('12345', '12354'),
      text!.replace('tab1', 'tab3'),
      // As if it were from another version, older or newer.
      text!.replace(/^(\S+) \d+/, `$1 ${UPGRADES.length + 2}`),
      text!.replace(/^(\S+) \d+/, `$1 ${UPGRADES.length}`),
      text!.replace('\n', ' '),
    ];
    const found = damaged.map((one) => {
      memory.setItem('the-long-count.game', one);
      return slot(memory).look().kind;
    });
    expect(found).toEqual(damaged.map(() => 'damaged'));
  });

  test('is noticed after any single letter has changed', () => {
    const memory = new Memory();
    slot(memory).take(GAME);
    const text = memory.getItem('the-long-count.game')!;
    const missed: number[] = [];
    for (let at = 0; at < text.length; at++) {
      const other = text[at] === 'x' ? 'y' : 'x';
      memory.setItem('the-long-count.game', text.slice(0, at) + other + text.slice(at + 1));
      if (slot(memory).look().kind !== 'damaged') missed.push(at);
    }
    expect(missed).toEqual([]);
  });

  test('gives way to the next game', () => {
    const memory = new Memory();
    memory.setItem('the-long-count.game', 'nonsense');
    expect(slot(memory).isTaken).toBe(false);
    expect(slot(memory).keep(GAME)).toBe('kept');
    expect(slot(memory).look()).toEqual({ kind: 'game', game: GAME });
  });
});

describe('a save from another version', () => {
  // A game was only its cash once, then it got a name, and then the cash was in cents.
  const upgrades: Upgrade[] = [
    (cash) => ({ cash, name: 'You' }),
    (game) => ({ ...(game as Game), cash: 100 * (game as Game).cash }),
  ];
  const savedBy = (version: number, game: unknown) => {
    const memory = new Memory();
    new SaveSlot<unknown>(memory, 'game', 'tab1', upgrades.slice(0, version - 1)).take(game);
    return memory;
  };

  test('is brought up to date one version at a time, from wherever it is', () => {
    const now = (version: number, game: unknown) =>
      slot(savedBy(version, game), 'tab2', upgrades).look();
    const wanted = { kind: 'game', game: { cash: 5_000, name: 'You' } };
    expect(now(1, 50)).toEqual(wanted);
    expect(now(2, { cash: 50, name: 'You' })).toEqual(wanted);
    expect(now(3, { cash: 5_000, name: 'You' })).toEqual(wanted);
  });

  test('is left alone when it’s newer than this page, and says so', () => {
    const memory = savedBy(3, GAME);
    expect(slot(memory, 'tab2', upgrades.slice(0, 1)).look()).toEqual({ kind: 'newer' });
    expect(slot(memory, 'tab2', upgrades).look()).toEqual({ kind: 'game', game: GAME });
  });

  test('is damaged if it can’t be brought up to date', () => {
    const broken: Upgrade[] = [
      () => {
        throw new Error('no such thing');
      },
    ];
    expect(slot(savedBy(1, 50), 'tab2', broken).look()).toEqual({ kind: 'damaged' });
  });

  test('from before there were lessons, needs all of them and keeps the rest', () => {
    const memory = new Memory();
    const riley = { name: 'Riley', level: 1, at: { part: 0, bookmark: null } };
    new SaveSlot<unknown>(memory, 'game', 'tab1', []).take(riley);
    expect(slot(memory, 'tab2').look()).toMatchObject({
      kind: 'game',
      game: { ...riley, known: [] },
    });
  });

  test('from before there were streaks, has none, and is at the same lesson of level 4', () => {
    const opened = (level: number, step: string, part: number, triesBefore: number) => {
      const memory = new Memory();
      const game = { name: 'Riley', level, step, triesBefore, at: { part, bookmark: { step: 2 } } };
      new SaveSlot<unknown>(memory, 'game', 'tab1', UPGRADES.slice(0, 1)).take(game);
      const found = slot(memory, 'tab2').look();
      if (found.kind !== 'game') throw new Error(found.kind);
      const now = found.game as unknown as typeof game & { streak: unknown };
      expect(now.at.bookmark).toEqual({ step: 2 });
      expect(now.streak).toEqual({ inARow: 0, faster: 0, changed: null });
      return now.at.part;
    };
    // In the scene, in the lesson after it, and at the page after that. Two more parts are between
    // the first two now.
    expect([0, 1, 2].map((part) => opened(4, 'lesson', part, 0))).toEqual([0, 3, 4]);
    // On another try there are only lessons, and nowhere else has anything changed.
    expect([0, 1].map((part) => opened(4, 'lesson', part, 1))).toEqual([0, 1]);
    expect([opened(4, 'table', 1, 0), opened(5, 'lesson', 1, 0)]).toEqual([1, 1]);
  });

  test('is what this version writes, so that the next one knows it', () => {
    const memory = new Memory();
    slot(memory).take(GAME);
    const [first] = memory.getItem('the-long-count.game')!.split('\n');
    expect(first).toMatch(new RegExp(`^the-long-count ${UPGRADES.length + 1} tab1 \\w+$`));
  });
});

describe('a game that’s open in two tabs', () => {
  test('belongs to whoever opened it last, and the other can’t save over it', () => {
    const memory = new Memory();
    const [one, two] = [slot(memory, 'tab1'), slot(memory, 'tab2')];
    one.take({ ...GAME, cash: 100 });
    expect([one.isTaken, two.isTaken]).toEqual([false, true]);
    expect(two.keep({ ...GAME, cash: 1 })).toBe('taken');

    two.take({ ...GAME, cash: 200 });
    expect([one.isTaken, two.isTaken]).toEqual([true, false]);
    expect(one.keep({ ...GAME, cash: 999 })).toBe('taken');
    expect(two.keep({ ...GAME, cash: 50 })).toBe('kept');
    expect(one.look()).toEqual({ kind: 'game', game: { ...GAME, cash: 50 } });
    // Until it's taken back.
    one.take({ ...GAME, cash: 50 });
    expect(two.keep(GAME)).toBe('taken');
  });
});

describe('storage that doesn’t work', () => {
  const refuse = () => {
    throw new Error('The user has said no.');
  };

  test('is said to be so, and never stops the game', () => {
    const blocked: Keeper = { getItem: refuse, setItem: refuse };
    for (const keeper of [null, blocked]) {
      expect(slot(keeper).look()).toEqual({ kind: 'nothing' });
      expect(slot(keeper).isTaken).toBe(false);
      expect(slot(keeper).take(GAME)).toBe('not kept');
      expect(slot(keeper).keep(GAME)).toBe('not kept');
    }
  });

  test('that’s full isn’t taken for another page, until there really is one', () => {
    const memory = new Memory();
    slot(memory, 'tab1').take(GAME);
    let full = true;
    const keeper: Keeper = {
      getItem: (key) => memory.getItem(key),
      setItem: (key, text) => (full ? refuse() : memory.setItem(key, text)),
    };
    // The page before this one saved last, and this one can't.
    const now = slot(keeper, 'tab2');
    expect([now.take(GAME), now.isTaken, now.keep(GAME)]).toEqual(['not kept', false, 'not kept']);
    // Somebody else opens it, and has room.
    slot(memory, 'tab3').take(GAME);
    expect([now.isTaken, now.keep(GAME)]).toEqual([true, 'taken']);

    // With room again it's saved, and from then on any other name is somebody else's.
    const later = slot(keeper, 'tab4');
    later.take(GAME);
    full = false;
    expect(later.keep({ ...GAME, cash: 1 })).toBe('kept');
    expect(later.look()).toEqual({ kind: 'game', game: { ...GAME, cash: 1 } });
    slot(memory, 'tab3').take(GAME);
    expect(later.isTaken).toBe(true);
  });

  test('that’s full goes on after somebody else had the game and has left, whoever they were', () => {
    const memory = new Memory();
    slot(memory, 'tab1').take(GAME);
    const now = slot({ getItem: (key) => memory.getItem(key), setItem: refuse }, 'tab2');
    now.take(GAME);
    slot(memory, 'tab3').take(GAME);
    expect(now.isTaken).toBe(true);
    // The player comes back to this page and carries on here.
    now.take(GAME);
    expect([now.isTaken, now.keep(GAME)]).toEqual([false, 'not kept']);
  });

  test('that was full while a table was taken over doesn’t bring back an older one later', () => {
    const memory = new Memory();
    let full = true;
    const first = slot(memory, 'tab1');
    first.take(GAME);
    const setItem = (key: string, text: string) => (full ? refuse() : memory.setItem(key, text));
    const second = slot({ getItem: (key) => memory.getItem(key), setItem }, 'tab2');
    expect(second.take(GAME)).toBe('not kept');
    // The first tab could never be told, and plays on.
    expect(first.keep({ ...GAME, cash: 1 })).toBe('kept');
    full = false;
    expect(second.keep(GAME)).toBe('taken');
    expect(first.look()).toEqual({ kind: 'game', game: { ...GAME, cash: 1 } });
  });

  test('that was full gives back what it couldn’t keep, until somebody has played on elsewhere', () => {
    const memory = new Memory();
    slot(memory, 'tab1').take(GAME);
    const now = slot({ getItem: (key) => memory.getItem(key), setItem: refuse }, 'tab2');
    const unsaved = { ...GAME, cash: 1 };
    now.take(unsaved);
    expect(now.lookPast(unsaved)).toEqual({ kind: 'game', game: unsaved });
    expect(now.lookPast(null)).toEqual({ kind: 'game', game: GAME });
    // Somebody else has it open, and hasn't done anything yet.
    slot(memory, 'tab3').take(GAME);
    expect(now.isTaken).toBe(true);
    expect(now.lookPast(unsaved)).toEqual({ kind: 'game', game: unsaved });
    slot(memory, 'tab3').take({ ...GAME, cash: 2 });
    expect(now.lookPast(unsaved)).toEqual({ kind: 'game', game: { ...GAME, cash: 2 } });
  });

  test('keeps the last game that did fit when it’s full', () => {
    const memory = new Memory();
    slot(memory).take(GAME);
    const full: Keeper = { getItem: (key) => memory.getItem(key), setItem: refuse };
    expect(slot(full).keep({ ...GAME, cash: 1 })).toBe('not kept');
    expect(slot(full).look()).toEqual({ kind: 'game', game: GAME });
  });
});
