import { boxOf, turn, type Area, type Box, type Point } from './geometry.ts';

/** A card is this much taller than it is wide, like a real one: 63 by 88 millimeters. */
export const CARD_HEIGHT = 1.4;

/**
 * The corner of a card with its rank, in card widths. Another card may lie over anything else.
 * The drawing keeps the rank inside this, and the tests keep everything off it.
 */
export const RANK_CORNER = { x: 0.04, y: 0.04, w: 0.39, h: 0.37 };

/**
 * Where a card's value goes when that aid is on, in card widths. It's under the suit, or on top of
 * the suit where another row of cards covers the rest.
 */
export const TAGS = {
  below: { x: 0.025, y: 0.7, w: 0.42, h: 0.31 },
  onSuit: { x: 0.045, y: 0.42, w: 0.38, h: 0.2 },
} as const;
export type TagPlace = keyof typeof TAGS;
/** Cards lie a little crooked, so the next row has to leave a bit more than a value needs. */
const VALUES_ROW = TAGS.onSuit.y + TAGS.onSuit.h + 0.015;

/** How far the next card of a hand lies from the last one, in card widths. Clear of its rank. */
const NEXT_CARD = 0.469;
const NEXT_ROW = 0.44;
/** With room to spare, rows are this far apart, so that the suit under each rank shows too. */
const ROOMY_ROW = 0.66;

/** How big the box for four and six decks is, in card widths. Its front is at the shoe's place. */
export const SHOE_BOX = { w: 1.4, above: 1.6, below: 0.62 };

export interface SeatPlace {
  /** The middle of the space this seat has to itself, turned to face the dealer. */
  space: Box;
  /** The widest a card gets with one hand, and after a split. */
  card: number;
  splitCard: number;
  /** How wide a chip is with one hand, and after a split. */
  chip: number;
  splitChip: number;
}

/** Everything about one of the two layouts. All in its own pixels, scaled to fit the window. */
export interface Layout {
  name: 'phone' | 'desktop';
  width: number;
  height: number;
  /** The felt's edge: straight at the dealer's side, and one curve for the players. */
  felt: { left: number; bottom: number; shoulder: number; belly: number; reach: number };
  rail: number;
  /** Seat 0 acts first, and it's on the right as the players see it. */
  seats: readonly SeatPlace[];
  dealer: { space: Area; card: number };
  /** Where the discards stand, tipped so that the players see how high they are. */
  tray: Area;
  /** Where cards come from. One or two decks lie on the felt there, and more are in a box. */
  shoe: { at: Point; card: number; angle: number };
  /** Where the dealer puts the cut card once it's out. */
  cutCard: Point & { angle: number };
  /** The dealer's chips. */
  rack: Area;
  text: { total: number; money: number; gap: number };
  /**
   * What the felt says: the size of its letters, how far down the middle of each line is, how much
   * the lines hang down toward the middle, and how far the insurance line reaches to each side.
   */
  print: {
    size: number;
    y: number;
    small: number;
    smallY: number;
    width: number;
    sag: number;
    line: number;
  };
  /**
   * Kept free for the controls, which are built on top of the table. No card, chip or number is
   * ever under one of these, whatever has been dealt.
   */
  keptFree: Readonly<Record<KeptFree, readonly Area[]>>;
}

/**
 * What the free parts of the table are for. `notes` is for the pit boss, or a dealer who talks.
 * `answer` is for a word after a wrong play. It lies over `notes`, and on a phone over `levers` too,
 * so nothing may be in those while it's there.
 */
export type KeptFree =
  'plays' | 'levers' | 'aids' | 'advice' | 'cash' | 'notes' | 'answer' | 'menu';

const PHONE_SEATS: readonly SeatPlace[] = [
  seat({ x: 701, y: 108.8, w: 123, h: 197, angle: -9 }, 45, 32, 24, 18),
  seat({ x: 586.5, y: 220, w: 123, h: 205, angle: -5 }, 45, 32, 24, 18),
  seat({ x: 422, y: 235, w: 188, h: 251, angle: 0 }, 62, 45, 32, 24),
];

const DESKTOP_SEATS: readonly SeatPlace[] = [
  seat({ x: 1196, y: 250, w: 202, h: 296, angle: -14 }, 82, 55, 46, 32),
  seat({ x: 1015, y: 463, w: 207, h: 346, angle: -7 }, 82, 55, 46, 32),
  seat({ x: 720, y: 460, w: 340, h: 508, angle: 0 }, 112, 82, 58, 44),
];

function seat(
  space: Box,
  card: number,
  splitCard: number,
  chip: number,
  splitChip: number,
): SeatPlace {
  return { space, card, splitCard, chip, splitChip };
}

/** The other side of the table is the same, seen in a mirror. */
function bothSides(width: number, right: readonly SeatPlace[]): SeatPlace[] {
  const left = right.slice(0, 2).map((place) => {
    const { space } = place;
    return { ...place, space: { ...space, x: width - space.x, angle: -space.angle } };
  });
  return [...right, ...left.reverse()];
}

/** A phone held sideways. The corners under the thumbs stay free. */
export const PHONE: Layout = {
  name: 'phone',
  width: 844,
  height: 390,
  felt: { left: 36, bottom: 374, shoulder: 70, belly: 250, reach: 190 },
  rail: 24,
  seats: bothSides(844, PHONE_SEATS),
  dealer: { space: { x: 334, y: 18.5, w: 176, h: 84 }, card: 50 },
  tray: { x: 227, y: 2, w: 78, h: 104 },
  shoe: { at: { x: 590, y: 31 }, card: 42, angle: 6 },
  cutCard: { x: 534, y: 44, angle: 4 },
  rack: { x: 330, y: -8, w: 184, h: 20 },
  text: { total: 12, money: 11.5, gap: 2.4 },
  print: { size: 13, y: 129, small: 8.5, smallY: 148, width: 330, sag: 15, line: 226 },
  keptFree: {
    plays: [
      { x: 666, y: 300, w: 178, h: 90 },
      { x: 778, y: 180, w: 66, h: 120 },
    ],
    levers: [
      { x: 0, y: 178, w: 66, h: 212 },
      { x: 66, y: 318, w: 74, h: 72 },
    ],
    aids: [{ x: 0, y: 0, w: 66, h: 177 }],
    advice: [{ x: 778, y: 119, w: 66, h: 60 }],
    cash: [{ x: 524, y: 332, w: 138, h: 56 }],
    notes: [{ x: 144, y: 329, w: 182, h: 61 }],
    answer: [{ x: 0, y: 329, w: 326, h: 61 }],
    menu: [{ x: 785, y: 0, w: 59, h: 118 }],
  },
};

/** A desktop window. The table is higher up, over a bar of buttons with their keys on them. */
export const DESKTOP: Layout = {
  name: 'desktop',
  width: 1440,
  height: 900,
  felt: { left: 74, bottom: 742, shoulder: 150, belly: 520, reach: 330 },
  rail: 44,
  seats: bothSides(1440, DESKTOP_SEATS),
  dealer: { space: { x: 566, y: 49, w: 308, h: 150 }, card: 90 },
  tray: { x: 382, y: 10, w: 124, h: 204 },
  shoe: { at: { x: 1018, y: 74 }, card: 76, angle: 6 },
  cutCard: { x: 916, y: 100, angle: 4 },
  rack: { x: 555, y: -10, w: 330, h: 46 },
  text: { total: 17, money: 16, gap: 5 },
  print: { size: 25, y: 254, small: 15.5, smallY: 292, width: 640, sag: 32, line: 352 },
  keptFree: {
    plays: [{ x: 956, y: 790, w: 484, h: 110 }],
    levers: [{ x: 0, y: 790, w: 484, h: 110 }],
    aids: [{ x: 500, y: 796, w: 324, h: 96 }],
    advice: [{ x: 832, y: 796, w: 116, h: 96 }],
    cash: [{ x: 24, y: 664, w: 210, h: 116 }],
    notes: [{ x: 1192, y: 622, w: 240, h: 160 }],
    answer: [{ x: 1192, y: 622, w: 240, h: 160 }],
    menu: [{ x: 1364, y: 8, w: 68, h: 140 }],
  },
};

/** The layout made for a window of this size. */
export function layoutFor(width: number, height: number): Layout {
  return Math.min(width, height) < 520 ? PHONE : DESKTOP;
}

/** How to draw the layout in a window: as big as fits, in the middle, against the top edge. */
export function fit({ width, height }: Layout, window: { width: number; height: number }) {
  const scale = Math.min(window.width / width, window.height / height);
  return { scale, x: (window.width - width * scale) / 2, y: 0 };
}

/** The edge of the felt, moved outward by `out`, from the dealer's right around to the left. */
export function feltEdge({ width, felt }: Layout, out = 0, steps = 60): Point[] {
  const { left, bottom, shoulder, belly, reach } = felt;
  const middle = width / 2;
  const from = { x: left, y: shoulder };
  const half: Point[] = [{ x: left - out, y: -20 }];
  const pull = [from, { x: left, y: belly }, { x: reach, y: bottom }, { x: middle, y: bottom }];
  for (let step = 0; step <= steps; step++) {
    const at = step / steps;
    const point = curve(pull, at);
    const ahead = curve(pull, Math.min(1, at + 0.001));
    const back = curve(pull, Math.max(0, at - 0.001));
    const length = Math.hypot(ahead.x - back.x, ahead.y - back.y);
    half.push({
      x: point.x - ((ahead.y - back.y) / length) * out,
      y: point.y + ((ahead.x - back.x) / length) * out,
    });
  }
  const mirrored = half.slice(0, -1).reverse();
  return [...half, ...mirrored.map(({ x, y }) => ({ x: width - x, y }))];
}

function curve([a, b, c, d]: Point[], t: number): Point {
  const s = 1 - t;
  const mix = (from: number, one: number, two: number, to: number) =>
    s * s * s * from + 3 * s * s * t * one + 3 * s * t * t * two + t * t * t * to;
  return { x: mix(a!.x, b!.x, c!.x, d!.x), y: mix(a!.y, b!.y, c!.y, d!.y) };
}

/** What has to fit for one hand. */
export interface HandSize {
  cards: number;
  /** Piles of chips: the bet, what was added to it, and what it won. */
  piles: number;
}

/** Where one hand is, with everything that belongs to it. */
export interface HandPlace {
  /** In the order they were dealt. A later card lies on top of an earlier one. */
  cards: Box[];
  /** Where each card's value can go, or null where the next row leaves no room for it. */
  tags: (TagPlace | null)[];
  /** Under the cards: what they add up to, and then how the hand came out. */
  total: Box;
  /** The bottom chip of each pile. */
  piles: Point[];
  chip: number;
  /** How high a pile may get. */
  pileHeight: number;
  /** How much the bet is. */
  money: Box;
}

export interface SeatHands {
  hands: HandPlace[];
  /** On the insurance line, in front of the cards. Only ever used with one hand of two cards. */
  insurance: { chips: Point; chip: number; money: Box };
  /** The printed circle, where the first bet goes. */
  circle: Point;
  /** Where this player's own chips come from and go to: just inside the rail. */
  edge: Point;
  /** Beside this seat, where the dealer's arm would come past, so that chips don't cross cards. */
  way: Point;
}

/** Places everything at a seat. */
export function placeSeat(layout: Layout, index: number, sizes: readonly HandSize[]): SeatHands {
  const place = layout.seats[index]!;
  const { space } = place;
  const { text } = layout;
  const gap = place.splitCard * 0.06;
  const column = (space.w + gap) / Math.max(1, sizes.length);
  const split = sizes.length > 1;
  const chip = split ? Math.min(place.splitChip, column - gap) : place.chip;
  // After a split, each hand has one pile, and what it wins goes on top.
  const pileHeight = chip * 1.28;

  // From the bottom up: what the bet is, the chips, the total, and then the cards.
  const moneyY = space.h / 2 - text.money * 0.65;
  // Piles stand straight up even where the seat is turned, so they need a little more room.
  const slant = Math.abs(Math.sin((space.angle * Math.PI) / 180));
  const chipsY =
    moneyY - text.money * 0.65 - text.gap - place.chip * (0.5 + slant * (split ? 0 : 1));
  const pileTop = chipsY + place.chip / 2 - pileHeight - slant * chip * 1.5;
  const totalY = pileTop - text.gap - text.total * 0.7;
  const cardsBottom = totalY - text.total * 0.7 - text.gap;
  const cardsHeight = cardsBottom + space.h / 2 - text.gap * 0.6;

  const roomy = sizes.length > 2 ? place.splitCard : place.card;
  const cardWidth = Math.min(
    ...sizes.map(({ cards }) =>
      biggestCard(cards, column - gap, cardsHeight, roomy, split ? NEXT_ROW : VALUES_ROW),
    ),
  );

  // The same number across and the same rows for every hand here, so that they line up.
  const across = Math.max(
    1,
    Math.floor((column - gap - cardWidth) / (cardWidth * NEXT_CARD) + 1.001),
  );
  const mostRows = Math.max(1, ...sizes.map(({ cards }) => Math.ceil(cards / across)));
  const row = Math.min(ROOMY_ROW, (cardsHeight / cardWidth - CARD_HEIGHT) / (mostRows - 1));

  const totalWidth = Math.min(column - gap / 2, text.total * 5.4);
  const moneyWidth = Math.min(column - gap / 2, text.money * 5.4);

  const at = (x: number, y: number, w: number, h: number, angle = 0): Box => {
    const turned = turn({ x, y }, space.angle);
    return { x: space.x + turned.x, y: space.y + turned.y, w, h, angle: space.angle + angle };
  };

  const hands = sizes.map(({ cards, piles }, hand): HandPlace => {
    const middle = (hand - (sizes.length - 1) / 2) * column;
    const lastRow = Math.floor((cards - 1) / across) * across;
    const covered = row >= VALUES_ROW - 0.001 ? 'onSuit' : null;
    return {
      cards: fanOut(cards, across, cardWidth, row).map(({ x, y }, card) =>
        at(middle + x, cardsBottom + y, cardWidth, cardWidth * CARD_HEIGHT, lean(card)),
      ),
      tags: Array.from({ length: cards }, (_, card) => (card >= lastRow ? 'below' : covered)),
      total: at(middle, totalY, totalWidth, text.total * 1.4),
      money: at(middle, moneyY, moneyWidth, text.money * 1.3),
      chip,
      pileHeight,
      // The bet stays where it is. What's added to it and what it wins go to either side.
      piles: [0, 1, -1]
        .slice(0, piles)
        .map((side) => at(middle + side * chip * 1.06, chipsY + (place.chip - chip) / 2, 0, 0)),
    };
  });

  const insuranceChip = place.chip * 0.7;
  const insuranceWidth = Math.min(text.money * 7.4, space.w - insuranceChip - text.gap * 4);
  const insuranceY = cardsBottom - cardWidth * CARD_HEIGHT - text.gap * 2 - insuranceChip / 2;
  return {
    hands,
    insurance: {
      chips: at(-insuranceWidth / 2, insuranceY, 0, 0),
      chip: insuranceChip,
      money: at(insuranceChip / 2 + text.gap * 2, insuranceY, insuranceWidth, text.money * 1.3),
    },
    circle: at(0, chipsY, 0, 0),
    edge: at(0, space.h / 2 + layout.rail * 0.8, 0, 0),
    way: at((index < 2 ? -1 : 1) * (space.w / 2 + text.gap), 0, 0, 0),
  };
}

/** The dealer's cards, side by side until there are too many. */
export function placeDealer({ dealer, text }: Layout, count: number) {
  const { space } = dealer;
  const beside = 1.08;
  const shown = Math.max(2, count);
  const step = Math.min(beside, (space.w / dealer.card - 1) / (shown - 1));
  const width = step >= NEXT_CARD ? dealer.card : space.w / (1 + NEXT_CARD * (shown - 1));
  const apart = Math.max(step, NEXT_CARD) * width;
  const middle = space.x + space.w / 2;
  const cards = Array.from({ length: count }, (_, card): Box => {
    const x = middle + (card - (shown - 1) / 2) * apart;
    const height = width * CARD_HEIGHT;
    return { x, y: space.y + height / 2, w: width, h: height, angle: lean(card + 3) * 0.7 };
  });
  const total = boxOf({
    x: middle - text.total * 2.7,
    y: space.y + dealer.card * CARD_HEIGHT + text.gap,
    w: text.total * 5.4,
    h: text.total * 1.4,
  });
  return { cards, total };
}

/** The biggest cards that fit so many into a space, in as few rows as that sensibly takes. */
function biggestCard(
  count: number,
  width: number,
  height: number,
  most: number,
  nextRow: number,
): number {
  const sizes = Array.from({ length: Math.max(1, count) }, (_, index) => {
    const rows = index + 1;
    const across = Math.ceil(count / rows);
    return Math.min(
      most,
      width / (1 + Math.max(0, across - 1) * NEXT_CARD),
      height / (CARD_HEIGHT + (rows - 1) * nextRow),
    );
  });
  // One row is easier to read than two, so a second one has to be worth it.
  const biggest = Math.max(...sizes);
  return sizes.find((size) => size > biggest * 0.84)!;
}

/** The middle of each card, from the middle of the bottom edge of the hand. */
function fanOut(count: number, across: number, card: number, gap: number): Point[] {
  const rows = Math.ceil(count / across);
  const height = card * CARD_HEIGHT;
  return Array.from({ length: count }, (_, index) => {
    const row = Math.floor(index / across);
    const inThisRow = Math.min(across, count - row * across);
    return {
      x: ((index % across) - (inThisRow - 1) / 2) * card * NEXT_CARD,
      y: -height / 2 - (rows - 1 - row) * card * gap,
    };
  });
}

/** Nobody lays cards down perfectly straight. */
function lean(card: number): number {
  return [-0.7, 0.5, -0.3, 0.6, -0.4, 0.2, 0.5, -0.5][card % 8]!;
}
