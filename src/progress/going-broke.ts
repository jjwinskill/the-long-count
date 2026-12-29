import type { Rules } from '../engine/rules.ts';
import type { Cents } from '../engine/money.ts';
import { COUNT_FACTS } from './count-facts.ts';
import type { Level } from './levels.ts';
import type { ReportCard } from './report-card.ts';

/** Money is worked with in this many steps at the most. For a rich player each one is bigger. */
const MOST_STEPS = 1_000;
/** Luck hardly ever gets anybody further ahead than this many usual swings, and then it's enough. */
const FAR_AHEAD = 4;
/** Different bets at one count that are told apart. The ones that are most alike go together. */
const MOST_KINDS = 5;

/**
 * How likely it is that a player who sits down with this much, and bets the way they did, can't make
 * the smallest bet any more before the level is over. From 0 to 1.
 *
 * It follows every amount the player could have, hand by hand, with how the count moves in this
 * town. The bets are the ones on the card: at each count, each of them as often as it was made
 * there. How closely this matches playing it all out is in docs/research/simulation-results.md.
 */
export function chanceOfGoingBroke(
  level: Pick<Level, 'rules' | 'smallestBet' | 'length'>,
  staked: ReportCard['staked'],
  cash: Cents,
): number {
  const has = cash / level.smallestBet;
  if (has < 1) return 1;
  if (staked.length === 0) return 0;
  const { results, edges, next } = factsFor(level.rules);
  const { hands } = level.length;
  const reach = has + rootMeanSquare(staked) * FAR_AHEAD * Math.sqrt(hands);
  // Half a bet is the least that anything comes to, so there's no use in a smaller step.
  const step = Math.max(0.5, reach / MOST_STEPS);
  const top = Math.ceil(reach / step);
  const smallest = 1 / step;
  const bets = betsByCount(staked, edges.length);
  const usual = results.reduce((sum, [comesTo, share]) => sum + comesTo * share, 0);

  // The chance of each amount at each count. A visit begins with a fresh shoe, so with a count of 0.
  let now = edges.map(() => new Float64Array(top + 1));
  now[0]![Math.floor(has / step)] = 1;
  let broke = 0;
  for (let hand = 0; hand < hands; hand++) {
    const after = edges.map(() => new Float64Array(top + 1));
    now.forEach((amounts, count) => {
      // The edge moves some hands from lost to won, and leaves the rest of the results alone.
      const moved = (edges[count]! - usual) / 2;
      const ends = new Float64Array(top + 1);
      for (let at = 1; at <= top; at++) {
        const chance = amounts[at]!;
        if (chance < TOO_SMALL) continue;
        for (const { bet, often } of bets[count]!) {
          const puts = Math.min(bet / step, at);
          for (const [comesTo, share] of results) {
            const comes = comesTo === 1 ? share + moved : comesTo === -1 ? share - moved : share;
            const there = chance * often * comes;
            const left = Math.min(top, at + puts * comesTo);
            if (left < smallest) {
              broke += there;
              continue;
            }
            // Between two steps, some of it goes to each, so that nothing is won or lost by it.
            const below = Math.floor(left);
            const above = left - below;
            ends[Math.max(1, below)]! += there * (1 - above);
            if (above > 0) ends[below + 1]! += there * above;
          }
        }
      }
      next[count]!.forEach((goes, to) => {
        const there = after[to]!;
        for (let at = 1; at <= top; at++) there[at]! += goes * ends[at]!;
      });
    });
    now = after;
  }
  return Math.min(1, broke);
}

/** Not worth following any further. */
const TOO_SMALL = 1e-10;

/** The numbers for these rules, as shares of 1. Percentages that were rounded don't always add up. */
function factsFor(rules: Rules) {
  const facts = COUNT_FACTS.find((town) => town.rules === rules);
  if (!facts) throw new Error('Nobody has counted how often each count comes with these rules.');
  const often = sharesOf(facts.results.map(([, share]) => share));
  return {
    results: facts.results.map(([halves], index) => [halves / 2, often[index]!] as const),
    edges: facts.edges.map((edge) => edge / 100),
    next: facts.next.map(sharesOf),
  };
}

function sharesOf(parts: readonly number[]): number[] {
  const all = parts.reduce((sum, part) => sum + part, 0);
  return parts.map((part) => part / all);
}

/** The bet that swings as much as all of these do together. Big ones count for more than their share. */
function rootMeanSquare(bets: readonly { bet: number; often?: number }[]): number {
  const all = bets.reduce((sum, { often = 1 }) => sum + often, 0);
  return Math.sqrt(bets.reduce((sum, { bet, often = 1 }) => sum + bet * bet * often, 0) / all);
}

interface Kind {
  bet: number;
  often: number;
}

/**
 * The bets made at each count, in smallest bets, with the share of each. At a count that never came
 * the player would have bet as at the nearest one that did.
 */
function betsByCount(staked: ReportCard['staked'], places: number): Kind[][] {
  const made: number[][] = Array.from({ length: places }, () => []);
  for (const { count, bet } of staked) {
    made[Math.max(0, Math.min(places - 1, count))]!.push(bet);
  }
  const there = made.flatMap((bets, place) => (bets.length > 0 ? [place] : []));
  return made.map((_, place) => {
    const nearest = there.reduce((one, other) =>
      Math.abs(other - place) < Math.abs(one - place) ? other : one,
    );
    return kindsOf(made[nearest]!);
  });
}

/** The same bets as a few kinds, from small to big. */
function kindsOf(bets: readonly number[]): Kind[] {
  const kinds = [...new Set(bets)]
    .toSorted((one, other) => one - other)
    .map((bet) => ({ bet, often: bets.filter((other) => other === bet).length / bets.length }));
  while (kinds.length > MOST_KINDS) {
    const apart = kinds.slice(1).map(({ bet }, index) => bet / kinds[index]!.bet);
    const at = apart.indexOf(Math.min(...apart));
    const alike = kinds.slice(at, at + 2);
    const often = alike.reduce((sum, kind) => sum + kind.often, 0);
    kinds.splice(at, 2, { bet: rootMeanSquare(alike), often });
  }
  return kinds;
}
