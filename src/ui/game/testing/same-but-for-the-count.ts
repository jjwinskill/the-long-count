import { decksOf, type Rank } from '../../../engine/card.ts';
import { dollars } from '../../../engine/money.ts';
import { RENO } from '../../../engine/rules.ts';
import { seededRandom } from '../../../engine/shuffle.ts';
import { stackedShoe } from '../../../engine/testing/stacked.ts';
import { heatAt, type Lever, type Stage } from '../../../heat/heat.ts';
import type { SittingOptions } from '../sitting.ts';
import { aids, dealt } from './sit-down.ts';

/**
 * Visits that anybody watching the chips would take for the same one: the same bets, the same hands
 * won and lost, and the same number of cards at every moment. Only the count is another one, and
 * it's far apart. So whatever differs between two of them has the count in it.
 */

/** Two cards for the player beside ours, two for ours, and three for the dealer. */
interface Shoe {
  other: readonly string[];
  player: readonly string[];
  /** The dealer always takes one card, and busts with it or beats our player. */
  busts: readonly string[];
  beats: readonly string[];
}

/** `T` is any card that's worth ten. Everybody stands on what they have here, by the chart or by choice. */
export const SHOES = {
  climbing: {
    other: ['9 3', '8 4', '7 5', '9 4', '8 5', '7 6'],
    player: ['2 4', '3 5', '2 5', '4 3', '2 3'],
    busts: ['6 7 9', '5 8 9', '6 8 8', '5 9 8', '6 9 7'],
    beats: ['6 6 5', '5 6 6', '5 7 6', '6 8 5', '5 9 4', '4 9 6', '6 9 3'],
  },
  level: {
    other: ['T 3', 'T 2'],
    player: ['T 5', 'T 4', '9 8', 'T 2'],
    busts: ['6 7 9', '6 T 8', '5 8 T', '6 8 9'],
    beats: ['5 T 6', '6 7 7', '6 T 5'],
  },
  falling: {
    other: ['T T', 'A 9', 'T T', 'T 9'],
    player: ['T T', 'T 9', 'T 8'],
    busts: ['7 9 T', '8 8 T', '9 7 T', '8 6 T'],
    beats: ['7 9 5', '8 8 5', '9 7 5', '7 7 7'],
  },
} as const satisfies Record<string, Shoe>;
export type ShoeName = keyof typeof SHOES;

interface Hand {
  /** What's done before the bet. */
  first: Lever | null;
  /** In smallest bets, and 0 for a hand that's sat out. */
  bet: number;
  won: boolean;
}

/** What this player does in every one of the visits. */
function plan(seed: number, hands: number, mayRest: boolean): Hand[] {
  const random = seededRandom(seed);
  let played = 3;
  return Array.from({ length: hands }, () => {
    const chance = random();
    // The dealer always wants three hands from a player who has sat one out.
    const rests = mayRest && played >= 3 && chance < 0.2;
    played = rests ? 0 : played + 1;
    return {
      first: random() < 0.12 ? 'tip' : random() < 0.2 ? 'drink' : null,
      bet: rests ? 0 : [1, 1, 2, 4, 8, 8][Math.floor(random() * 6)]!,
      won: random() < 0.6,
    };
  });
}

const DECKS = 6;
const TENS: readonly Rank[] = ['10', 'J', 'Q', 'K'];

function shoeFor(name: ShoeName, hands: readonly Hand[]) {
  const { other, player, busts, beats } = SHOES[name];
  const left = decksOf(DECKS).map(({ rank }) => rank);
  let tens = 0;
  /** Takes the next of these that there are still enough cards for. */
  const pick = (from: readonly string[], at: number): Rank[] => {
    for (let one = 0; one < from.length; one++) {
      const ranks = from[(at + one) % from.length]!.split(' ').map((rank) =>
        rank === 'T' ? TENS[tens++ % 4]! : (rank as Rank),
      );
      const rest = [...left];
      const there = ranks.every((rank) => {
        const place = rest.indexOf(rank);
        if (place >= 0) rest.splice(place, 1);
        return place >= 0;
      });
      if (!there) continue;
      left.splice(0, left.length, ...rest);
      return ranks;
    }
    throw new Error(`Not enough cards for so many ${name} hands.`);
  };
  // As many as there can be before the cut card is out.
  const cards = hands.slice(0, 17).flatMap(({ bet, won }, at) => {
    const [o1, o2] = pick(other, at);
    const [up, hole, next] = pick(won ? busts : beats, at);
    if (bet === 0) return [o1!, up!, o2!, hole!, next!];
    const [p1, p2] = pick(player, at);
    return [o1!, p1!, up!, o2!, p2!, hole!, next!];
  });
  return stackedShoe(DECKS, ['9', ...cards]);
}

/** What a screen reader says, without the parts that are about the cards. */
function withoutTheCards(says: string): string {
  return says
    .replace(/(?:You|Dealer|Seat \d): (?:\d+|jack|queen|king|ace)\./g, '')
    .replace(/The dealer turns over an? \w+\.|You have \d+\.|The dealer busts with \d+\./g, '')
    .replace(/, \d+ against \d+\./g, '.');
}

export interface Visit {
  /** Everything there is to see and hear except for the cards, at every moment. */
  seen: string[];
  /** The count each time a bet jumped, and each time the stranger said something. */
  jumped: number[];
  talked: number[];
  stages: Set<Stage | 'out'>;
  earlyShuffles: number;
}

const WORTH = (rank: Rank) => (/^[2-6]$/.test(rank) ? 1 : /^[789]$/.test(rank) ? 0 : -1);

/** One visit, with this shoe. Two with the same seed are the same in all but the count. */
export function visitWith(
  name: ShoeName,
  seed: number,
  from: Stage,
  /** Another kind of table, such as one where the dealer talks and nobody watches. */
  change: Partial<SittingOptions> = {},
): Visit {
  // Nobody can sit out a hand where nobody's watching.
  const hands = plan(seed, 60, change.heat ?? true);
  let at = 0;
  const { sitting, stage, settle } = dealt('', {
    rules: { ...RENO, decks: DECKS, dealtBeforeShuffle: 0.3 },
    others: 1,
    cash: dollars(100_000),
    // With them gone, nothing that's said or shown has any business with the count.
    aids: aids('gone'),
    heat: true,
    remembered: heatAt(from),
    chatter: seededRandom(seed + 1),
    shuffle: () => shoeFor(name, hands.slice(at)),
    ...change,
  });
  const visit: Visit = {
    seen: [],
    jumped: [],
    talked: [],
    stages: new Set(),
    earlyShuffles: 0,
  };
  let running = 0;
  let line: string | null = null;
  const look = (when: string) => {
    const { says, heat, ...rest } = sitting.view;
    visit.seen.push(JSON.stringify([when, rest, heat, says.number, withoutTheCards(says.words)]));
    visit.stages.add(heat ? heat.stage : 'out');
    const said = heat?.chatter ?? rest.dealer?.says ?? null;
    if (said && said !== line) visit.talked.push(running);
    line = said;
  };
  stage.listen({
    shown: (event) => {
      if (event.type === 'shuffled') running = 0;
      if (event.type === 'shuffle-called') visit.earlyShuffles += 1;
      if ('card' in event) running += WORTH(event.card.rank);
      look(event.type);
    },
  });
  let last = 0;
  for (const { first, bet } of hands) {
    if (first) sitting.pull(first);
    if (bet === 0) sitting.pull('sit out');
    else {
      for (let chip = 0; chip < bet; chip++) sitting.addChip(dollars(25));
      if (last > 0 && bet > 2 * last) visit.jumped.push(running);
      sitting.deal();
      last = bet;
    }
    look('after the bet');
    // The shoe for the hands after this one, if there's a shuffle.
    at += 1;
    settle();
    sitting.play('stand');
    settle();
    look('after the hand');
    if (sitting.view.over) break;
  }
  return visit;
}
