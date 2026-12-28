import type { Card } from '../engine/card.ts';
import type { Cents } from '../engine/money.ts';
import type { Rules } from '../engine/rules.ts';
import { corners, type Box, type Point } from './geometry.ts';
import { placeDealer, placeSeat, ROOMY_HANDS, type Layout } from './layout.ts';
import type { Shown, ShownHand } from './shown.ts';
import { betText, dealerText, handText } from './words.ts';

/** How a label is drawn. The words always say it too, so color is never the only sign. */
export type Tone = 'total' | 'turn' | 'won' | 'lost' | 'even' | 'money' | 'notice';

export type Look =
  | { type: 'card'; card: Card | null }
  /** `height` is how high the pile may get. */
  | { type: 'chips'; amount: Cents; height: number }
  | { type: 'label'; text: string; tone: Tone; w: number; h: number }
  | { type: 'tray'; cards: number }
  /** One or two decks, face down where they're dealt from. */
  | { type: 'deck'; cards: number }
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
  /** From 0 to 1, for a hand that's out of the round. */
  dim: number;
  /** How far it's off the table, from 0 to 1. */
  lift: number;
  /** For a card: 0 is face down, 1 is face up, and it's on its edge halfway. */
  faceUp: number;
  /** For chips: where their owner sits. */
  edge: Point | null;
}

export type Scene = ReadonlyMap<string, Thing>;

const DIMMED = 0.35;

/** Four decks are too many to hold, so they're dealt from a box. */
export function inABox(decks: Rules['decks']): boolean {
  return decks > 2;
}

/** Everything on the table, at rest. */
export function sceneOf(shown: Shown, layout: Layout, decks: Rules['decks']): Scene {
  const scene = new Map<string, Thing>();
  const add = (key: string, look: Look, at: Point & Partial<Thing>, size: number, z: number) => {
    const { x, y, angle = 0, dim = 0, edge = null } = at;
    const faceUp = look.type === 'card' && look.card ? 1 : 0;
    scene.set(key, { key, look, x, y, angle, size, z, alpha: 1, dim, lift: 0, faceUp, edge });
  };
  const label = (key: string, text: string, tone: Tone, { w, h, ...at }: Box) => {
    if (text) add(key, { type: 'label', text, tone, w, h }, at, w, 500);
  };

  add('tray', { type: 'tray', cards: shown.discards }, layout.tray, layout.tray.w, 0);
  if (!inABox(decks) && shown.cardsLeft > 0) {
    const { at, angle, card } = layout.shoe;
    add('deck', { type: 'deck', cards: shown.cardsLeft }, { ...at, angle }, card, 1);
  }
  if (shown.cutCardOut) {
    add('cut-card', { type: 'cut-card' }, layout.cutCard, layout.shoe.card, 1);
  }

  const house = placeDealer(layout, shown.dealer.length);
  shown.dealer.forEach(({ key, card }, index) => {
    add(
      `card-${key}`,
      { type: 'card', card },
      house.cards[index]!,
      house.cards[index]!.w,
      100 + index,
    );
  });
  label('total-dealer', dealerText(shown.dealer), 'total', house.total);

  shown.seats.forEach((seat, index) => {
    if (!seat) return;
    const { hands } = seat;
    const roomy = hands.length <= ROOMY_HANDS;
    const piles = hands.map((hand) => pilesFor(hand, roomy));
    const sizes = hands.map(({ cards }, hand) => ({
      cards: Math.max(1, cards.length),
      piles: piles[hand]!.length,
    }));
    const place = placeSeat(layout, index, sizes);
    const { edge } = place;

    hands.forEach((hand, at) => {
      const { cards, total, money, chip, pileHeight, piles: spots } = place.hands[at]!;
      const out = hand.result === 'bust' || hand.result === 'lose';
      const dim = out ? DIMMED : 0;
      const itsTurn = shown.turn?.seat === index && shown.turn.hand === at;
      hand.cards.forEach(({ key, card }, order) => {
        const box = cards[order]!;
        add(`card-${key}`, { type: 'card', card }, { ...box, dim }, box.w, 100 + order);
      });
      piles[at]!.forEach(({ name, amount }, pile) => {
        const spot = { ...spots[pile]!, edge };
        add(
          `${name}-${hand.key}`,
          { type: 'chips', amount, height: pileHeight },
          spot,
          chip,
          50 + pile,
        );
      });
      label(`total-${hand.key}`, handText(hand), toneOf(hand, itsTurn), total);
      label(`money-${hand.key}`, betText(hand, roomy), 'money', money);
      if (itsTurn && cards.length > 0) {
        const { middle, w, h, angle } = around(cards);
        add('light', { type: 'light', h }, { ...middle, angle }, w, 10);
      }
    });

    if (seat.insurance > 0) {
      const { chips, chip, money } = place.insurance;
      const look: Look = { type: 'chips', amount: seat.insurance, height: chip * 1.35 };
      add(`insurance-${index}`, look, { ...chips, edge }, chip, 50);
      const text = betText({ ...hands[0]!, bet: seat.insurance, result: null });
      label(`insured-${index}`, `Insurance ${text}`, 'money', money);
    }
  });
  return scene;
}

/** The bet, what was added to it, and what it won. A lost bet has gone to the dealer. */
function pilesFor(hand: ShownHand, roomy: boolean): { name: string; amount: Cents }[] {
  const { bet, doubled, result, net } = hand;
  if (result === 'bust' || result === 'lose') return [];
  const piles =
    doubled && roomy
      ? [
          { name: 'bet', amount: bet / 2 },
          { name: 'added', amount: bet / 2 },
        ]
      : [{ name: 'bet', amount: bet }];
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
