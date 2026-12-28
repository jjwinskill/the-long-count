import { describe, expect, test } from 'vitest';
import type { TableEvent } from '../engine/events.ts';
import { HOT_SPRINGS, LAS_VEGAS } from '../engine/rules.ts';
import { playAtRandom } from '../engine/testing/random-game.ts';
import { between, type Change } from './between.ts';
import { DESKTOP, PHONE, type Layout } from './layout.ts';
import { sceneOf, type Scene, type Thing } from './scene.ts';
import { nothingShown, show } from './shown.ts';

const known = new Map<string, Change[]>();

/** Every change of a long game that has some of everything in it. Worked out once a layout. */
function changes(layout: Layout, cardValues = false): Change[] {
  const name = `${layout.name} ${cardValues}`;
  const found = known.get(name) ?? [];
  if (found.length > 0) return found;
  known.set(name, found);
  for (const rules of [LAS_VEGAS, HOT_SPRINGS]) {
    const shown = nothingShown();
    let before: Scene = sceneOf(shown, layout, rules.decks, cardValues);
    playAtRandom({ rules, seed: 9, actions: 700 }, ({ events }) => {
      for (const event of events) {
        show(shown, event);
        const after = sceneOf(shown, layout, rules.decks, cardValues);
        found.push({ before, after, event });
        before = after;
      }
    });
  }
  return found;
}

const PARTS = [0.001, 0.2, 0.5, 0.8, 0.999];

/** Everything about where a thing is and which way it faces. Not how clearly it can be seen. */
function place({ x, y, angle, size, lift, faceUp }: Thing): string {
  return [x, y, angle, size, lift, faceUp].join(' ');
}

describe('from one moment to the next', () => {
  test('with reduce motion, nothing is ever between two places', () => {
    const problems: string[] = [];
    const kinds = new Set<TableEvent['type']>();
    for (const change of changes(PHONE)) {
      kinds.add(change.event.type);
      const places = new Set([...change.before.values(), ...change.after.values()].map(place));
      for (const part of PARTS) {
        const stage = { layout: PHONE, decks: 4, reduceMotion: true } as const;
        for (const thing of between(change, part, stage)) {
          // The word "Shuffling" is the only thing with no place before or after.
          if (thing.key === 'shuffling' || places.has(place(thing))) continue;
          problems.push(`${thing.key} moves during "${change.event.type}"`);
        }
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
    // Every kind of event that shows something was in there.
    expect(kinds.size).toBeGreaterThanOrEqual(18);
  });

  test('with reduce motion, what is new fades in and what is gone fades out', () => {
    const problems: string[] = [];
    let checked = 0;
    for (const change of changes(PHONE)) {
      const stage = { layout: PHONE, decks: 4, reduceMotion: true } as const;
      const [early, late] = [0.05, 0.95].map(
        (part) => new Map(between(change, part, stage).map((thing) => [thing.key, thing.alpha])),
      );
      for (const key of change.after.keys()) {
        if (change.before.has(key)) continue;
        checked += 1;
        if (early!.get(key)! > 0.1 || late!.get(key)! < 0.9)
          problems.push(`${key} doesn't fade in`);
      }
      for (const key of change.before.keys()) {
        if (change.after.has(key)) continue;
        checked += 1;
        const gone = `${key}-going`;
        if (early!.get(gone)! < 0.9 || late!.get(gone)! > 0.1)
          problems.push(`${key} doesn't fade out`);
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
    expect(checked).toBeGreaterThan(1000);
  });

  test('nothing jumps: everything starts where it was and lands exactly where it belongs', () => {
    const problems: string[] = [];
    for (const layout of [PHONE, DESKTOP]) {
      const near = layout.width * 0.02;
      for (const change of changes(layout)) {
        const stage = { layout, decks: 4, reduceMotion: false } as const;
        const at = (part: number) =>
          new Map(between(change, part, stage).map((thing) => [thing.key, thing]));
        const [start, end] = [at(0.0001), at(0.9999)];
        const far = (one: Thing, other: Thing) =>
          Math.hypot(one.x - other.x, one.y - other.y) > near;
        for (const [key, thing] of change.before) {
          const first = start.get(key);
          if (!first || far(first, thing)) problems.push(`${key} jumps at "${change.event.type}"`);
        }
        for (const [key, thing] of change.after) {
          const last = end.get(key);
          if (!last || far(last, thing)) problems.push(`${key} misses at "${change.event.type}"`);
        }
      }
    }
    expect(problems.slice(0, 5)).toEqual([]);
  });

  test('a bet stays where it was put when it is doubled, paid or pushed', () => {
    const moved: string[] = [];
    let checked = 0;
    for (const layout of [PHONE, DESKTOP]) {
      for (const { before, after, event } of changes(layout)) {
        if (event.type !== 'settled' && !(event.type === 'played' && event.play === 'double'))
          continue;
        for (const [key, { x, y }] of before) {
          const later = after.get(key);
          if (!key.startsWith('bet-') || !later) continue;
          checked += 1;
          if (x !== later.x || y !== later.y) moved.push(`${key} moved at "${event.type}"`);
        }
      }
    }
    expect(moved.slice(0, 5)).toEqual([]);
    expect(checked).toBeGreaterThan(500);
  });

  test('the discard tray fills up hand by hand, and ends with every card that was cleared', () => {
    const rounds = changes(PHONE).filter(({ event }) => event.type === 'round-over');
    const stage = { layout: PHONE, decks: 4, reduceMotion: false } as const;
    const cardsAt = (change: Change, part: number) => {
      const { look } = between(change, part, stage).find(({ key }) => key === 'tray')!;
      return look.type === 'tray' ? look.cards : NaN;
    };
    const problems: string[] = [];
    for (const change of rounds) {
      const counts = Array.from({ length: 41 }, (_, step) => cardsAt(change, step / 40));
      const cleared = [...change.before.values()].filter(({ look }) => look.type === 'card').length;
      if (counts.at(-1)! - counts[0]! !== cleared) problems.push(`ended at ${counts.join(' ')}`);
      if (counts.some((count, at) => count < (counts[at - 1] ?? 0))) problems.push('it shrank');
      // The first hand takes a while to get there, and they don't all arrive at once.
      if (counts[10] !== counts[0]) problems.push(`filled too soon: ${counts.join(' ')}`);
      if (new Set(counts).size < 3) problems.push(`filled in one go: ${counts.join(' ')}`);
    }
    expect(problems.slice(0, 3)).toEqual([]);
    expect(rounds.length).toBeGreaterThan(50);
  });

  test('a card comes out of the shoe face down and lands face up', () => {
    const dealt = changes(PHONE).find(({ event }) => event.type === 'card-dealt')!;
    const [key] = [...dealt.after.keys()].filter((name) => !dealt.before.has(name));
    const stage = { layout: PHONE, decks: 4, reduceMotion: false } as const;
    const card = (part: number) => between(dealt, part, stage).find((thing) => thing.key === key)!;
    const { at } = PHONE.shoe;
    expect(Math.hypot(card(0.001).x - at.x, card(0.001).y - at.y)).toBeLessThan(5);
    expect(card(0.001).faceUp).toBe(0);
    expect(card(0.999).faceUp).toBe(1);
  });

  test('no total and no card value is there before the card it belongs to has landed', () => {
    const early: string[] = [];
    let checked = 0;
    const words = (things: Iterable<Thing>) =>
      [...things]
        .flatMap(({ look, alpha }) => (look.type === 'label' && alpha > 0 ? [look.text] : []))
        .toSorted()
        .join(', ');
    const tags = (things: Iterable<Thing>) =>
      [...things].filter(({ look, alpha }) => look.type === 'card' && look.tag && alpha > 0).length;
    for (const change of changes(PHONE, true)) {
      if (!('card' in change.event)) continue;
      checked += 1;
      for (const reduceMotion of [true, false]) {
        const stage = { layout: PHONE, decks: 4, reduceMotion } as const;
        for (const part of PARTS) {
          const now = between(change, part, stage);
          if (words(now) !== words(change.before.values())) early.push(`${words(now)} at ${part}`);
          if (tags(now) > tags(change.before.values())) early.push(`a value at ${part}`);
        }
        const landed = between(change, 1, stage);
        if (tags(landed) !== tags(change.before.values()) + 1) early.push('no value on landing');
      }
    }
    expect(early.slice(0, 5)).toEqual([]);
    expect(checked).toBeGreaterThan(500);
  });

  test('the face-down card shows nothing until it is turned over', () => {
    const down = changes(PHONE).filter(({ event }) => event.type === 'dealer-dealt-face-down');
    const stage = { layout: PHONE, decks: 4, reduceMotion: false } as const;
    const looks = down.flatMap((change) =>
      [...PARTS, 1].flatMap((part) =>
        between(change, part, stage)
          .filter(({ key }) => !change.before.has(key) && key.startsWith('card-'))
          .map(({ look, faceUp }) => ({ look, faceUp })),
      ),
    );
    expect(looks.length).toBeGreaterThan(100);
    expect(looks.filter(({ faceUp }) => faceUp > 0)).toEqual([]);
    expect(looks.filter(({ look }) => look.type !== 'card' || look.card !== null)).toEqual([]);
  });
});
