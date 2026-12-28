import { describe, expect, test } from 'vitest';
import { seededRandom } from '../engine/shuffle.ts';
import { boxOf, corners, inside, overlap, turn, type Box } from './geometry.ts';
import {
  CARD_HEIGHT,
  DESKTOP,
  feltEdge,
  PHONE,
  placeDealer,
  placeSeat,
  RANK_CORNER,
  SHOE_BOX,
  TAGS,
  type HandSize,
  type Layout,
} from './layout.ts';

/** How many cards the dealer has, and how many are in each hand at each seat. */
interface Mix {
  dealer: number;
  seats: number[][];
}

/** The hardest hands anyone has to be able to read. The player is in the middle. */
const HARDEST: Mix[] = [
  { dealer: 2, seats: [[2], [2], [4, 3, 5, 3], [2], [2]] },
  { dealer: 6, seats: [[5], [4], [5, 4, 6, 4], [4], [5]] },
  { dealer: 5, seats: [[7], [7], [7, 7, 7, 7], [7], [7]] },
  { dealer: 8, seats: Array.from({ length: 5 }, () => [5, 5, 5, 5]) },
  { dealer: 10, seats: [[2, 2], [3, 5, 2], [11], [6, 2], [2, 2, 8]] },
];

/** Those, and a thousand more that nobody chose. */
function mixes(): Mix[] {
  const random = seededRandom(1964);
  const upTo = (most: number) => 1 + Math.floor(random() * most);
  const some = <T>(count: number, make: () => T) => Array.from({ length: count }, make);
  const chosen = some(1000, () => ({
    dealer: upTo(9),
    seats: some(5, () => some(random() < 0.5 ? 1 : upTo(4), () => upTo(random() < 0.8 ? 5 : 8))),
  }));
  return [...HARDEST, ...chosen];
}

interface Thing {
  name: string;
  /** Cards of one hand lie on each other on purpose. */
  hand: string;
  box: Box;
  card: boolean;
}

/** Everything on the table, with every pile of chips a hand can have. */
function everything(layout: Layout, { dealer, seats }: Mix): Thing[] {
  const things: Thing[] = [];
  const add = (hand: string, what: string, box: Box, card = false) =>
    things.push({ name: `${what} of ${hand}`, hand, box, card });
  const house = placeDealer(layout, dealer);
  house.cards.forEach((box, card) => add('dealer', `card ${card}`, box, true));
  add('dealer', 'total', house.total);
  seats.forEach((counts, seat) => {
    // After a split, each hand has one pile. A single hand can have three.
    const piles = counts.length > 1 ? 1 : 3;
    const sizes = counts.map((cards): HandSize => ({ cards, piles }));
    const { hands, insurance } = placeSeat(layout, seat, sizes);
    hands.forEach((place, hand) => {
      const name = `seat ${seat}, hand ${hand}`;
      place.cards.forEach((box, card) => add(name, `card ${card}`, box, true));
      add(name, 'total', place.total);
      add(name, 'money', place.money);
      place.piles.forEach((pile, at) => add(name, `pile ${at}`, pileBox(place, pile)));
    });
    if (counts.length === 1 && counts[0] === 2) {
      const { chips, chip, money } = insurance;
      add(`seat ${seat}`, 'insurance', { ...chips, w: chip, h: chip, angle: 0 });
      add(`seat ${seat}`, 'insurance money', money);
    }
  });
  return things;
}

/** A pile grows straight up from its bottom chip. */
function pileBox(
  { chip, pileHeight }: { chip: number; pileHeight: number },
  at: Box | { x: number; y: number },
): Box {
  return { x: at.x, y: at.y + chip / 2 - pileHeight / 2, w: chip, h: pileHeight, angle: 0 };
}

function rankOf(card: Box): Box {
  return partOf(card, RANK_CORNER);
}

/** The middle of the suit under the rank, which is enough to tell it by. */
function suitOf(card: Box): Box {
  const { x, y, w, h } = RANK_CORNER;
  return partOf(card, { x: x + w * 0.3, y: y + h + 0.06, w: w * 0.4, h: 0.15 });
}

function partOf(card: Box, { x, y, w, h }: typeof RANK_CORNER): Box {
  const from = turn(
    { x: (x + w / 2) * card.w - card.w / 2, y: (y + h / 2) * card.w - card.h / 2 },
    card.angle,
  );
  return {
    x: card.x + from.x,
    y: card.y + from.y,
    w: w * card.w,
    h: h * card.w,
    angle: card.angle,
  };
}

/** The problems with every mix, at most a few of them, so that a failure can be read. */
function problems(find: (layout: Layout, mix: Mix) => string[]): string[] {
  const found: string[] = [];
  for (const layout of [PHONE, DESKTOP]) {
    for (const mix of mixes()) {
      const where = `${layout.name}, ${JSON.stringify(mix.seats)}`;
      found.push(...find(layout, mix).map((problem) => `${problem} (${where})`));
      if (found.length > 5) return found.slice(0, 5);
    }
  }
  return found;
}

/** What stands on the table all the time. */
function furniture({ tray, rack, shoe, cutCard }: Layout): Box[] {
  const { at, angle, card } = shoe;
  const { w, above, below } = SHOE_BOX;
  const middle = turn({ x: 0, y: ((below - above) / 2) * card }, angle);
  return [
    boxOf(tray),
    boxOf(rack),
    { x: at.x + middle.x, y: at.y + middle.y, w: w * card, h: (above + below) * card, angle },
    { ...cutCard, w: card, h: card * CARD_HEIGHT },
  ];
}

describe('any mix of hands, in both layouts', () => {
  test('nothing overlaps, except the cards of one hand', () => {
    const found = problems((layout, mix) => {
      const things = everything(layout, mix);
      return things.flatMap((one, index) =>
        things
          .slice(index + 1)
          .filter((other) => !(one.card && other.card && one.hand === other.hand))
          .filter((other) => overlap(one.box, other.box))
          .map((other) => `${one.name} is on ${other.name}`),
      );
    });
    expect(found).toEqual([]);
  });

  test('no card covers the rank of another', () => {
    const found = problems((layout, mix) => {
      const cards = everything(layout, mix).filter(({ card }) => card);
      return cards.flatMap((one, index) =>
        cards
          .slice(index + 1)
          .filter((later) => overlap(rankOf(one.box), later.box))
          .map((later) => `${later.name} covers the rank of ${one.name}`),
      );
    });
    expect(found).toEqual([]);
  });

  test("the suits of the player's own cards show too, with up to five cards in each hand", () => {
    const found = problems((layout, mix) => {
      const own = everything(layout, mix).filter(
        ({ card, hand }) => card && hand.includes('seat 2'),
      );
      const cards = mix.seats[2]!.some((count) => count > 5) ? [] : own;
      return cards.flatMap((one, index) =>
        cards
          .slice(index + 1)
          .filter((later) => overlap(suitOf(one.box), later.box))
          .map((later) => `${later.name} covers the suit of ${one.name}`),
      );
    });
    expect(found).toEqual([]);
  });

  test("a card's value has room of its own on the card, wherever it's shown", () => {
    const found = problems((layout, mix) =>
      mix.seats.flatMap((counts, seat) => {
        const sizes = counts.map((cards): HandSize => ({ cards, piles: 1 }));
        return placeSeat(layout, seat, sizes).hands.flatMap(({ cards, tags }, hand) => {
          const where = `seat ${seat}, hand ${hand}`;
          const clashes = tags.flatMap((tag, card) => {
            const own = cards[card]!;
            const box = tag && partOf(own, TAGS[tag]);
            if (!box) return [];
            const covered = cards.slice(card + 1).some((later) => overlap(box, later));
            const onRank = cards.some((other) => overlap(box, rankOf(other)));
            return covered || onRank ? [`the value of card ${card} of ${where} is in the way`] : [];
          });
          // The newest card always has one. So does every other, in a hand of up to seven cards,
          // and after a split in the player's own hands of up to five.
          const enough = counts.length === 1 ? 7 : seat === 2 ? 5 : 0;
          const missing =
            tags.at(-1) === null || (Math.max(...counts) <= enough && tags.includes(null));
          return missing ? [...clashes, `a value is missing in ${where}`] : clashes;
        });
      }),
    );
    expect(found).toEqual([]);
  });

  test('every rank is big enough to read', () => {
    const smallest = { phone: 10, desktop: 14 };
    const found = problems((layout, mix) =>
      everything(layout, mix)
        .filter(({ card, box }) => card && rankOf(box).h < smallest[layout.name])
        .map(({ name, box }) => `the rank of ${name} is ${rankOf(box).h.toFixed(1)} high`),
    );
    expect(found).toEqual([]);
  });

  test('everything is on the felt, and nothing is where the controls go', () => {
    const found = problems((layout, mix) => {
      const felt = feltEdge(layout);
      const controls = Object.entries(layout.keptFree).flatMap(([name, areas]) =>
        areas.map((area) => ({ name, box: boxOf(area) })),
      );
      const fixed = furniture(layout);
      return everything(layout, mix).flatMap(({ name, box }) => [
        ...corners(box)
          .filter((corner) => !inside(corner, felt))
          .map(() => `${name} hangs off the felt`),
        ...controls
          .filter((control) => overlap(control.box, box))
          .map((control) => `${name} is under the ${control.name}`),
        ...fixed.filter((thing) => overlap(thing, box)).map(() => `${name} is on the furniture`),
      ]);
    });
    expect(found).toEqual([]);
  });

  test('the tray, the chips, the shoe and the cut card are clear of each other', () => {
    for (const layout of [PHONE, DESKTOP]) {
      const things = furniture(layout);
      const clashes = things.flatMap((one, index) =>
        things.slice(index + 1).filter((other) => overlap(one, other)),
      );
      expect(clashes).toEqual([]);
    }
  });
});
