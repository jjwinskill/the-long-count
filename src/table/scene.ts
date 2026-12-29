import type { Card } from '../engine/card.ts';
import type { Cents } from '../engine/money.ts';
import type { Rules } from '../engine/rules.ts';
import type { Money } from '../progress/levels.ts';
import { corners, type Box, type Point } from './geometry.ts';
import { placeDealer, placeSeat, type Layout, type TagPlace } from './layout.ts';
import type { Shown, ShownCard, ShownHand } from './shown.ts';
import { betText, dealerText, handText } from './words.ts';

/** How a label is drawn. The words always say it too, so color is never the only sign. */
export type Tone = 'total' | 'turn' | 'won' | 'lost' | 'even' | 'money' | 'notice';

export type Look =
  /** `tag` is where its value is written on it, when that aid is on. */
  | { type: 'card'; card: Card | null; tag: TagPlace | null }
  /** `height` is how high the pile may get. */
  | { type: 'chips'; amount: Cents; height: number }
  | { type: 'label'; text: string; tone: Tone; w: number; h: number }
  | { type: 'tray'; cards: number }
  /** One or two decks, face down where they're dealt from. */
  | { type: 'deck'; cards: number }
  /** The next card, at the mouth of the box that more decks are dealt from. */
  | { type: 'next-card' }
  | { type: 'cut-card' }
  /** Part of the shoe in the dealer's hands, while it's being shuffled. */
  | { type: 'packet'; cards: number }
  /** A little more light on the hand that has to decide something. */
  | { type: 'light'; h: number };

/** One thing on the table, and where it is. All in the layout's own pixels. */
export interface Thing {
  /** The same for as long as it's the same thing, so that it can be followed around. */
  key: string;
  look: Look;
  x: number;
  y: number;
  angle: number;
  /** How wide it is. */
  size: number;
  /** A higher one lies on top. */
  z: number;
  alpha: number;
  /** Above 0 for a hand that's out of the round, and below 0 with more light on it. */
  dim: number;
  /** How far it's off the table, from 0 to 1. */
  lift: number;
  /** For a card: 0 is face down, 1 is face up, and it's on its edge halfway. */
  faceUp: number;
  /** For cards: whose hand they're in. The dealer clears one hand after another. */
  hand: string;
  /** For chips: where their owner sits, and the way from there to the dealer. */
  owner: { edge: Point; way: Point } | null;
}

export type Scene = ReadonlyMap<string, Thing>;

const DIMMED = 0.3;
const LIT = -0.3;

/** Four decks are too many to hold, so they're dealt from a box. */
export function inABox(decks: Rules['decks']): boolean {
  return decks > 2;
}

/** Everything on the table, at rest. With `cardValues`, what each card counts is written on it. */
export function sceneOf(
  shown: Shown,
  layout: Layout,
  decks: Rules['decks'],
  cardValues = false,
  playedFor: Money = 'dollars',
): Scene {
  const scene = new Map<string, Thing>();
  const add = (key: string, look: Look, at: Point & Partial<Thing>, size: number, z: number) => {
    const { x, y, angle = 0, dim = 0, hand = '', owner = null } = at;
    const faceUp = look.type === 'card' && look.card ? 1 : 0;
    const still = { alpha: 1, lift: 0, faceUp };
    scene.set(key, { key, look, x, y, angle, size, z, dim, hand, owner, ...still });
  };
  const addCard = (
    { key, card }: ShownCard,
    at: Box & Partial<Thing>,
    order: number,
    tag: TagPlace | null,
  ) =>
    add(
      `card-${key}`,
      { type: 'card', card, tag: cardValues && card ? tag : null },
      at,
      at.w,
      100 + order,
    );
  const label = (key: string, text: string, tone: Tone, { w, h, ...at }: Box) => {
    if (text) add(key, { type: 'label', text, tone, w, h }, at, w, 500);
  };

  add('tray', { type: 'tray', cards: shown.discards }, layout.tray, layout.tray.w, 0);
  if (shown.cardsLeft > 0) {
    const { at, angle, card } = layout.shoe;
    const look: Look = inABox(decks)
      ? { type: 'next-card' }
      : { type: 'deck', cards: shown.cardsLeft };
    add('deck', look, { ...at, angle }, card, 1);
  }
  if (shown.cutCardOut) {
    add('cut-card', { type: 'cut-card' }, layout.cutCard, layout.shoe.card, 1);
  }

  const house = placeDealer(layout, shown.dealer.length);
  shown.dealer.forEach((card, order) => {
    addCard(card, { ...house.cards[order]!, hand: 'dealer' }, order, 'below');
  });
  label('total-dealer', dealerText(shown.dealer), 'total', house.total);

  shown.seats.forEach((seat, index) => {
    if (!seat) return;
    const { hands } = seat;
    const roomy = hands.length === 1;
    const piles = hands.map((hand) => pilesFor(hand, roomy));
    const sizes = hands.map(({ cards }, hand) => ({
      cards: Math.max(1, cards.length),
      piles: piles[hand]!.length,
    }));
    const place = placeSeat(layout, index, sizes);
    const owner = { edge: place.edge, way: place.way };

    hands.forEach((hand, at) => {
      const { cards, tags, total, money, chip, pileHeight, piles: spots } = place.hands[at]!;
      const out = hand.result === 'bust' || hand.result === 'lose';
      const itsTurn = shown.turn?.seat === index && shown.turn.hand === at;
      const dim = out ? DIMMED : itsTurn ? LIT : 0;
      hand.cards.forEach((card, order) => {
        const spot = { ...cards[order]!, dim, hand: String(hand.key) };
        addCard(card, spot, order, tags[order]!);
      });
      piles[at]!.forEach(({ name, amount }, pile) => {
        const spot = { ...spots[pile]!, owner };
        add(
          `${name}-${hand.key}`,
          { type: 'chips', amount, height: pileHeight },
          spot,
          chip,
          50 + pile,
        );
      });
      label(`total-${hand.key}`, handText(hand), toneOf(hand, itsTurn), total);
      label(`money-${hand.key}`, betText(hand, roomy, playedFor), 'money', money);
      if (itsTurn && cards.length > 0) {
        const { middle, w, h, angle } = around(cards);
        add('light', { type: 'light', h }, { ...middle, angle }, w, 10);
      }
    });

    if (seat.insurance > 0) {
      const { chips, chip, money } = place.insurance;
      const look: Look = { type: 'chips', amount: seat.insurance, height: chip * 1.3 };
      add(`insurance-${index}`, look, { ...chips, owner }, chip, 50);
      const line = { ...hands[0]!, bet: seat.insurance, result: null };
      const text = betText(line, false, playedFor);
      label(`insured-${index}`, `Insurance ${text}`, 'money', money);
    }
  });
  return scene;
}

/**
 * The bet, what was added to it, and what it won. A lost bet has gone to the dealer. After a split
 * there's no room beside a bet, so everything goes on top of it.
 */
function pilesFor(hand: ShownHand, roomy: boolean): { name: string; amount: Cents }[] {
  const { bet, doubled, result, net } = hand;
  if (result === 'bust' || result === 'lose') return [];
  if (!roomy) return [{ name: 'bet', amount: bet + net }];
  const piles = [{ name: 'bet', amount: doubled ? bet / 2 : bet }];
  if (doubled) piles.push({ name: 'added', amount: bet / 2 });
  if (net > 0) piles.push({ name: 'won', amount: net });
  return piles;
}

function toneOf({ result }: ShownHand, itsTurn: boolean): Tone {
  switch (result) {
    case 'blackjack':
    case 'win':
      return 'won';
    case 'lose':
    case 'bust':
      return 'lost';
    case 'push':
      return 'even';
    case null:
      return itsTurn ? 'turn' : 'total';
  }
}

/** The space a hand's cards take up, turned the way they are. */
function around(cards: readonly Box[]) {
  const all = cards.flatMap(corners);
  const xs = all.map(({ x }) => x);
  const ys = all.map(({ y }) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return {
    middle: { x: (left + right) / 2, y: (top + bottom) / 2 },
    w: right - left,
    h: bottom - top,
    angle: 0,
  };
}
