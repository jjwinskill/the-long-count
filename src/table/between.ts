import type { TableEvent } from '../engine/events.ts';
import type { Rules } from '../engine/rules.ts';
import type { Point } from './geometry.ts';
import type { Layout } from './layout.ts';
import type { Look, Scene, Thing } from './scene.ts';
import { placePile, TOP_CARD } from './tray.ts';

export interface Change {
  before: Scene;
  after: Scene;
  /** What turned the one into the other. */
  event: TableEvent;
}

export interface Stage {
  layout: Layout;
  decks: Rules['decks'];
  /** Fade instead of moving. Nothing is then ever anywhere but where it was or where it will be. */
  reduceMotion: boolean;
}

/**
 * Everything on the table partway through a change, with `part` from 0 to 1. It remembers nothing,
 * so any part can be drawn at any time, and at 1 it's exactly the scene afterward.
 */
export function between(change: Change, part: number, stage: Stage): Thing[] {
  if (part >= 1) return [...change.after.values()];
  if (part <= 0) return [...change.before.values()];
  return stage.reduceMotion ? faded(change, part, stage) : moved(change, part, stage);
}

function moved({ before, after, event }: Change, part: number, stage: Stage): Thing[] {
  const things: Thing[] = [];
  const leaving = [...before.values()].filter(({ key }) => !after.has(key));
  const sweep = sweeping(leaving, part);
  for (const thing of leaving) {
    const gone =
      thing.look.type === 'card'
        ? sweepUp(thing, sweep.hands.get(thing.hand)!, event, stage)
        : leave(thing, part, event, stage);
    things.push(gone);
  }
  for (const thing of after.values()) {
    const old = before.get(thing.key);
    if (!old) {
      things.push(waitsForCard(thing, event) ? { ...thing, alpha: 0 } : enter(thing, part, stage));
      continue;
    }
    things.push(
      thing.look.type === 'tray' && old.look.type === 'tray'
        ? { ...thing, look: fillTray(old.look.cards, thing.look.cards, event, part, sweep.done) }
        : move(old, thing, part, event),
    );
    if (thing.look.type === 'chips' && old.look.type === 'chips') {
      const more = thing.look.amount - old.look.amount;
      if (more > 0) things.push(addChips(thing, more, part, event, stage));
    }
  }
  if (event.type === 'burned') things.push(burnCard(part, stage));
  if (event.type === 'shuffled') things.push(...shuffling(before, part, stage));
  return things;
}

/** One hand on its way to the discard tray. */
interface Sweep {
  /** How far along this hand is, from 0 to 1. */
  part: number;
  /** Where its cards are squared up into a packet. */
  packet: Point & { angle: number };
}

/** The dealer clears the players' hands one after another, and then the dealer's own. */
function sweeping(leaving: readonly Thing[], part: number) {
  const byHand = new Map<string, Thing[]>();
  for (const thing of leaving) {
    if (thing.look.type !== 'card') continue;
    byHand.set(thing.hand, [...(byHand.get(thing.hand) ?? []), thing]);
  }
  const dealer = byHand.get('dealer');
  if (dealer) {
    byHand.delete('dealer');
    byHand.set('dealer', dealer);
  }
  const hands = new Map<string, Sweep>();
  let done = 0;
  for (const [hand, cards] of byHand) {
    const own = share(part, hands.size, byHand.size);
    const { angle } = cards[0]!;
    const packet = {
      x: middle(cards.map(({ x }) => x)),
      y: middle(cards.map(({ y }) => y)),
      angle,
    };
    hands.set(hand, { part: own, packet });
    if (own > 0.97) done += cards.length;
  }
  return { hands, done };
}

function sweepUp(thing: Thing, sweep: Sweep, event: TableEvent, stage: Stage): Thing {
  const { part, packet } = sweep;
  const look = part > 0 ? withoutTag(thing.look) : thing.look;
  const tray = topOfTray(stage, event.type === 'round-over' ? event.discards : 0);
  const squared = approach(thing, { ...packet, size: thing.size }, easing(part / 0.35));
  return {
    ...thing,
    look,
    ...approach(squared, { ...tray, angle: 0 }, easing((part - 0.22) / 0.78)),
    dim: thing.dim * (1 - easing(part / 0.4)),
    faceUp: thing.faceUp * (1 - easing((part - 0.05) / 0.4)),
    lift: arc(part) * 0.22,
    alpha: part > 0.97 ? 0 : 1,
    z: 600 + thing.z,
  };
}

/** How many cards are in the tray: each hand counts from the moment it gets there. */
function fillTray(from: number, to: number, event: TableEvent, part: number, swept: number): Look {
  if (event.type === 'shuffled') return { type: 'tray', cards: to };
  if (event.type === 'round-over') return { type: 'tray', cards: Math.min(to, from + swept) };
  return { type: 'tray', cards: part > 0.96 ? to : from };
}

function move(old: Thing, thing: Thing, part: number, event: TableEvent): Thing {
  const at = slowing(part);
  const turning = old.faceUp !== thing.faceUp;
  const changed = old.look !== thing.look && part >= changesAt(event);
  const look = turning ? withoutTag(thing.look) : changed ? thing.look : old.look;
  const peeking = event.type === 'dealer-checked' && old.look.type === 'card' && !old.look.card;
  const lift = turning ? arc(part) * 0.7 : peeking ? arc(part) * 0.3 : 0;
  const inHand = event.type === 'shuffled' && thing.key === 'deck' && part < 0.97;
  return {
    ...thing,
    look,
    alpha: inHand ? 0 : thing.alpha,
    x: mix(old.x, thing.x, at),
    y: mix(old.y, thing.y, at) - (peeking ? arc(part) * thing.size * 0.05 : 0),
    angle: mix(old.angle, thing.angle, at) - (peeking ? arc(part) * 2 : 0),
    size: mix(old.size, thing.size, at),
    dim: mix(old.dim, thing.dim, at),
    faceUp: mix(old.faceUp, thing.faceUp, easing(part)),
    lift,
    z: Math.max(old.z, thing.z) + (turning ? 200 : 0),
  };
}

/** What a hand adds up to changes once its card has landed, not while it's in the air. */
function changesAt(event: TableEvent): number {
  return 'card' in event ? 1 : 0.5;
}

/** Whether this would give a card away before it has landed. */
function waitsForCard({ look }: Thing, event: TableEvent): boolean {
  return look.type === 'label' && changesAt(event) === 1;
}

/** A card's value is only written on it once it has landed. */
function withoutTag(look: Look): Look {
  return look.type === 'card' && look.tag ? { ...look, tag: null } : look;
}

function enter(thing: Thing, part: number, stage: Stage): Thing {
  const { shoe, rack } = stage.layout;
  switch (thing.look.type) {
    case 'card': {
      const at = slowing(part);
      return {
        ...thing,
        look: withoutTag(thing.look),
        x: mix(shoe.at.x, thing.x, at),
        y: mix(shoe.at.y, thing.y, at),
        angle: mix(shoe.angle, thing.angle, at),
        size: mix(shoe.card, thing.size, at),
        faceUp: thing.faceUp * easing((part - 0.25) / 0.5),
        lift: arc(part),
        z: 800,
      };
    }
    case 'cut-card':
      return slide(thing, { ...shoe.at, angle: shoe.angle }, slowing(part));
    case 'chips': {
      const { edge } = thing.owner!;
      const at = thing.key.startsWith('won')
        ? around(middleOf(rack), thing, thing, slowing(part))
        : slide(thing, edge, slowing(part));
      return { ...thing, ...at, alpha: easing(part / 0.2), lift: arc(part) * 0.6, z: 700 };
    }
    case 'deck':
    case 'next-card':
      return { ...thing, alpha: part < 0.97 ? 0 : 1 };
    default:
      return { ...thing, alpha: easing((part - 0.5) / 0.5) };
  }
}

function leave(thing: Thing, part: number, event: TableEvent, { layout }: Stage): Thing {
  if (thing.look.type !== 'chips') return { ...thing, alpha: 1 - easing(part / 0.35) };
  const lost = (event.type === 'settled' || event.type === 'insurance-settled') && event.net < 0;
  const at = easing(part);
  const { edge } = thing.owner!;
  return {
    ...thing,
    ...(lost
      ? around(middleOf(layout.rack), thing, thing, 1 - at)
      : { x: mix(thing.x, edge.x, at), y: mix(thing.y, edge.y, at) }),
    lift: arc(part) * 0.5,
    alpha: 1 - easing((part - 0.7) / 0.3),
    z: 700,
  };
}

/** More chips for a pile that's already there, from the dealer or from its owner. */
function addChips(
  pile: Thing,
  amount: number,
  part: number,
  event: TableEvent,
  stage: Stage,
): Thing {
  const { height } = pile.look as Extract<Look, { type: 'chips' }>;
  const look: Look = { type: 'chips', amount, height };
  const key = event.type === 'settled' ? `won-${pile.key}` : `${pile.key}-more`;
  // The pile itself takes over halfway, just as these arrive.
  const more = enter({ ...pile, key, look }, Math.min(1, part * 2), stage);
  return { ...more, alpha: part < 0.5 ? more.alpha : 0 };
}

/** Partway from the dealer's chips to a pile, past the seat instead of over its cards. */
function around(from: Point, to: Point, { owner }: Thing, at: number): Point {
  const { way } = owner!;
  const bend = { x: way.x * 2 - (from.x + to.x) / 2, y: way.y * 2 - (from.y + to.y) / 2 };
  return {
    x: mix(mix(from.x, bend.x, at), mix(bend.x, to.x, at), at),
    y: mix(mix(from.y, bend.y, at), mix(bend.y, to.y, at), at),
  };
}

function burnCard(part: number, stage: Stage): Thing {
  const { shoe } = stage.layout;
  const to = topOfTray(stage, 1);
  const at = easing(part);
  return {
    ...blank('burn', { type: 'card', card: null, tag: null }, 800),
    x: mix(shoe.at.x, to.x, at),
    y: mix(shoe.at.y, to.y, at),
    angle: mix(shoe.angle, 0, at),
    size: mix(shoe.card, to.size, at),
    lift: arc(part),
    alpha: part > 0.96 ? 0 : 1,
  };
}

/**
 * The discards come out of the tray, get riffled together twice in front of the dealer, and go
 * into the shoe. In the middle of a round the cards still on the table are in the way, so then they
 * go straight there.
 */
function shuffling(before: Scene, part: number, stage: Stage): Thing[] {
  const { layout } = stage;
  const { shoe, dealer } = layout;
  const from = topOfTray(stage, 0);
  const half = 26 * stage.decks;
  const whole = half * 2;
  const packet = (key: string, cards: number, at: Placed, z: number): Thing => ({
    ...blank(key, { type: 'packet', cards }, z),
    ...at,
  });
  if ([...before.keys()].some((key) => key.startsWith('card-'))) {
    const at = easing(part);
    return [packet('packet-0', whole, approach({ ...from, angle: 0 }, shoeEnd(shoe), at), 800)];
  }

  const spot = {
    x: dealer.space.x + dealer.space.w / 2,
    y: dealer.space.y + dealer.card * 0.8,
    angle: 0,
    size: dealer.card * 0.92,
  };
  const notice: Thing = {
    ...blank(
      'shuffling',
      { type: 'label', text: 'Shuffling', tone: 'notice', ...noticeSize(layout) },
      900,
    ),
    x: layout.width / 2,
    y: layout.print.smallY + layout.print.small * 7,
    size: noticeSize(layout).w,
    alpha: easing(part / 0.15) * (1 - easing((part - 0.85) / 0.15)),
  };
  const [bringing, mixing, putting] = [0.18, 0.82, 1];
  const halves = (apart: number, ripple: number) =>
    [-1, 1].map((side) =>
      packet(
        `packet-${side}`,
        half,
        {
          ...spot,
          x: spot.x + side * apart * spot.size * 0.62,
          y: spot.y + ripple * side * 1.5,
          angle: side * apart * 7,
        },
        800 + side,
      ),
    );
  if (part < bringing) {
    const at = easing(part / bringing);
    return [notice, packet('packet-0', whole, approach({ ...from, angle: 0 }, spot, at), 800)];
  }
  if (part < mixing) {
    const riffles = 2;
    const within = (((part - bringing) / (mixing - bringing)) * riffles) % 1;
    // Apart quickly, then together slowly, trembling as the cards fall.
    const apart = within < 0.3 ? easing(within / 0.3) : 1 - easing((within - 0.3) / 0.65);
    const ripple = within > 0.3 && within < 0.9 ? Math.sin(within * 160) : 0;
    return [notice, ...halves(apart, ripple)];
  }
  const at = easing((part - mixing) / (putting - mixing));
  return [notice, packet('packet-0', whole, approach(spot, shoeEnd(shoe), at), 800)];
}

function noticeSize({ text }: Layout): { w: number; h: number } {
  return { w: text.total * 8, h: text.total * 2 };
}

function shoeEnd({ at, angle, card }: Layout['shoe']) {
  return { ...at, angle, size: card };
}

/** The same change with nothing moving: what was there fades out, and what's new fades in. */
function faded({ before, after, event }: Change, part: number, stage: Stage): Thing[] {
  const coming = easing(part / 0.75);
  const going = 1 - easing((part - 0.25) / 0.75);
  const things: Thing[] = [];
  for (const thing of before.values()) {
    const next = after.get(thing.key);
    if (next && isStill(thing, next)) continue;
    if (waitsForCard(thing, event)) {
      things.push(thing);
      continue;
    }
    // One key can only be in one place, so the one that's going gets a name of its own.
    things.push({ ...thing, key: `${thing.key}-going`, alpha: thing.alpha * going });
  }
  for (const thing of after.values()) {
    const old = before.get(thing.key);
    if (old && isStill(old, thing)) {
      things.push(thing);
    } else if (!waitsForCard(thing, event)) {
      const look = withoutTag(thing.look);
      things.push({ ...thing, look, alpha: thing.alpha * coming });
    }
  }
  if (event.type === 'shuffled') {
    things.push(...shuffling(new Map(), 0.5, stage).filter(({ look }) => look.type === 'label'));
    things.at(-1)!.alpha = easing(part / 0.2) * (1 - easing((part - 0.8) / 0.2));
  }
  if (event.type === 'dealer-checked') {
    // The dealer looks under the card without anything moving, so the card dims for a moment.
    for (const thing of things) {
      if (thing.look.type === 'card' && !thing.look.card) thing.alpha = 1 - arc(part) * 0.5;
    }
  }
  return things;
}

/** Whether nothing about it can be seen to change. */
function isStill(old: Thing, thing: Thing): boolean {
  return (
    old.x === thing.x &&
    old.y === thing.y &&
    old.angle === thing.angle &&
    old.size === thing.size &&
    old.dim === thing.dim &&
    isAlike(old.look, thing.look)
  );
}

function isAlike(one: Look, other: Look): boolean {
  const names = Object.keys(one) as (keyof Look)[];
  return names.every((name) => one[name] === other[name]);
}

function blank(key: string, look: Look, z: number): Thing {
  const still = { x: 0, y: 0, angle: 0, size: 0, alpha: 1, dim: 0, lift: 0, faceUp: 0 };
  const nobody = { hand: '', owner: null };
  return { key, look, z, ...still, ...nobody };
}

function slide(thing: Thing, from: Point & { angle?: number }, at: number): Thing {
  return {
    ...thing,
    x: mix(from.x, thing.x, at),
    y: mix(from.y, thing.y, at),
    angle: mix(from.angle ?? thing.angle, thing.angle, at),
  };
}

type Placed = Point & { angle: number; size: number };

function approach(from: Placed, to: Placed, at: number): Placed {
  return {
    x: mix(from.x, to.x, at),
    y: mix(from.y, to.y, at),
    angle: mix(from.angle, to.angle, at),
    size: mix(from.size, to.size, at),
  };
}

function topOfTray({ layout: { tray }, decks }: Stage, cards: number): Point & { size: number } {
  const { x, bottom, height, card } = placePile(tray, decks, cards);
  return { x, y: bottom - height - (card * TOP_CARD) / 2, size: card };
}

function middleOf({ x, y, w, h }: { x: number; y: number; w: number; h: number }): Point {
  return { x: x + w / 2, y: y + h / 2 };
}

/** One of `count` that start one after another and finish together with the rest. */
function share(part: number, index: number, count: number): number {
  const each = 0.42;
  const start = count > 1 ? (index / (count - 1)) * (1 - each) : 0;
  return clamp((part - start) / each);
}

function middle(places: readonly number[]): number {
  return places.reduce((sum, place) => sum + place, 0) / places.length;
}

function mix(from: number, to: number, at: number): number {
  return from + (to - from) * at;
}

function clamp(part: number): number {
  return Math.min(1, Math.max(0, part));
}

/** Starts and stops gently. */
function easing(part: number): number {
  const at = clamp(part);
  return at * at * (3 - 2 * at);
}

/** Starts fast and slides to a stop, as a card does on felt. */
function slowing(part: number): number {
  return 1 - (1 - clamp(part)) ** 3;
}

/** Up and down again. */
function arc(part: number): number {
  return Math.sin(clamp(part) * Math.PI);
}
