import { LAS_VEGAS, RENO, type Rules } from '../../../src/engine/rules.ts';
import { dollars } from '../../../src/engine/money.ts';
import { FLAT, PERFECT } from '../player.ts';
import { measure, WON_PER_BET, type Measured } from '../statistics.ts';
import { number, show, showGain, table, type Bench, type Study } from '../study.ts';

type Soft17 = 'hits' | 'stands';
interface Game {
  rules: Rules;
  /** The house's edge in percent, from section 1 of docs/research/counting-math.md. */
  published: number;
  /** In millions, for a full run. */
  rounds: number;
}

/** With doubling on any two cards, unless it says otherwise. */
function game(
  decks: Rules['decks'],
  soft17: Soft17,
  doubleAfterSplit: boolean,
  published: number,
  rounds: number,
  doubleOn: Rules['doubleOn'] = 'any-two-cards',
): Game {
  const dealerHitsSoft17 = soft17 === 'hits';
  return {
    rules: { ...LAS_VEGAS, decks, dealerHitsSoft17, doubleAfterSplit, doubleOn },
    published,
    rounds,
  };
}

/** The three towns' games, two decks as most casinos play them, and Free Play's six decks. */
export const MAIN: Game[] = [
  game(1, 'hits', true, 0.04, 1_000),
  game(2, 'hits', true, 0.39, 400),
  { rules: RENO, published: 0.75, rounds: 400 },
  game(4, 'stands', true, 0.35, 400),
  game(6, 'stands', true, 0.41, 400),
];

export const REST: Game[] = [
  game(1, 'hits', false, 0.19, 200),
  game(1, 'stands', false, -0.003, 200),
  game(1, 'stands', true, -0.14, 200),
  game(2, 'hits', false, 0.54, 200),
  game(2, 'stands', false, 0.34, 200),
  game(2, 'stands', true, 0.19, 200),
  game(4, 'hits', false, 0.71, 200),
  game(4, 'hits', true, 0.56, 200),
  game(4, 'stands', false, 0.5, 200),
  game(6, 'hits', false, 0.76, 200),
  game(6, 'hits', true, 0.62, 200),
  game(6, 'stands', false, 0.55, 200),
];

/** What the checklist allows between a measured edge and the published one. */
const CLOSE_ENOUGH = 0.03;

export const houseEdge = compare('house-edge', 1, MAIN);
export const houseEdgeOfTheRest = compare('house-edge-rest', 2, REST);

function compare(name: string, seed: number, games: Game[]): Study {
  return {
    name,
    seed,
    run: async (bench) => {
      const rows = [];
      for (const { rules, published, rounds } of games) {
        const played = bench.many(rounds * 1e6, 40_000);
        const house = await measureEdge(bench, rules, played);
        const off = { value: house.value - published, margin: house.margin };
        rows.push([
          describe(rules),
          number(played / 1e6, bench.size === 'full' ? 0 : 2),
          `${published}%`,
          `${show(house, 3)}%`,
          showGain(off, 3),
          verdict(off.value, off.margin),
        ]);
      }
      return table(
        ['Game', 'Million hands', 'Published', 'Measured', 'Difference', 'Within 0.03'],
        rows,
      );
    },
  };
}

/** The house's edge in percent, over hands that each start from a full shuffle. */
export async function measureEdge(bench: Bench, rules: Rules, rounds: number): Promise<Measured> {
  const chunks = await bench.rounds({
    setting: { rules, smallestBet: dollars(1), others: 0, freshShuffle: true },
    skill: { ...PERFECT, plays: 'chart', chart: 'published', bets: FLAT },
    rounds,
  });
  const { value, margin } = measure(chunks, WON_PER_BET);
  return { value: -100 * value, margin: 100 * margin };
}

export function verdict(off: number, margin: number): string {
  if (Math.abs(off) + margin <= CLOSE_ENOUGH) return 'Yes';
  return Math.abs(off) - margin > CLOSE_ENOUGH ? 'No' : 'Too close to call';
}

/** A set of rules, the way the published tables name them. */
export function describe({ decks, dealerHitsSoft17, doubleAfterSplit, doubleOn }: Rules): string {
  return [
    decks === 1 ? '1 deck' : `${decks} decks`,
    dealerHitsSoft17 ? 'H17' : 'S17',
    doubleAfterSplit ? 'DAS' : 'no DAS',
    ...(doubleOn === '10-or-11' ? ['double 10 or 11 only'] : []),
  ].join(', ');
}
