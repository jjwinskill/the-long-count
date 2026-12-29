import type { Rules } from '../engine/rules.ts';
import type { Cents } from '../engine/money.ts';
import { COUNT_FACTS } from './count-facts.ts';
import type { Level } from './levels.ts';
import type { ReportCard } from './report-card.ts';

/** The most money that's worked with, in halves of the smallest bet. Beyond it, more changes nothing. */
const MOST = 8_000;
/** Luck hardly ever gets anybody further ahead than this many usual swings, and then it's enough. */
const FAR_AHEAD = 4;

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
  if (staked.length === 0) return 0;
  const { results, edges, next } = factsFor(level.rules);
  const bets = betsByCount(staked, edges.length);
  const usual = results.reduce((sum, [halves, share]) => sum + (halves * share) / 2, 0);
  const { hands } = level.length;
  const start = Math.floor((2 * cash) / level.smallestBet);
  if (start < SMALLEST) return 1;
  const usualBet = Math.sqrt(staked.reduce((sum, { bet }) => sum + bet * bet, 0) / staked.length);
  const top = Math.min(MOST, Math.ceil(start + 2 * usualBet * FAR_AHEAD * Math.sqrt(hands)));

  // The chance of each amount at each count. A visit begins with a fresh shoe, so with a count of 0.
  let now = edges.map(() => new Float64Array(top + 1));
  now[0]![Math.min(top, start)] = 1;
  let broke = 0;
  for (let hand = 0; hand < hands; hand++) {
    const after = edges.map(() => new Float64Array(top + 1));
    now.forEach((amounts, count) => {
      // The edge moves some hands from lost to won, and leaves the rest of the results alone.
      const moved = (edges[count]! - usual) / 2;
      const ends = new Float64Array(top + 1);
      for (let has = SMALLEST; has <= top; has++) {
        const chance = amounts[has]!;
        if (chance < TOO_SMALL) continue;
        for (const [bet, often] of bets[count]!) {
          const puts = Math.min(bet, has);
          for (const [halves, share] of results) {
            const comes = halves === 2 ? share + moved : halves === -2 ? share - moved : share;
            const left = Math.min(top, Math.round(has + (puts * halves) / 2));
            if (left < SMALLEST) broke += chance * often * comes;
            else ends[left]! += chance * often * comes;
          }
        }
      }
      next[count]!.forEach((goes, to) => {
        const there = after[to]!;
        for (let has = SMALLEST; has <= top; has++) there[has]! += goes * ends[has]!;
      });
    });
    now = after;
  }
  return Math.min(1, broke);
}

/** The smallest bet, in halves of it. */
const SMALLEST = 2;
/** Not worth following any further. */
const TOO_SMALL = 1e-10;

/** The numbers for these rules, as shares of 1. Percentages that were rounded don't always add up. */
function factsFor(rules: Rules) {
  const facts = COUNT_FACTS.find((town) => town.rules === rules);
  if (!facts) throw new Error('Nobody has counted how often each count comes with these rules.');
  const often = sharesOf(facts.results.map(([, share]) => share));
  return {
    results: facts.results.map(([halves], index) => [halves, often[index]!] as const),
    edges: facts.edges.map((edge) => edge / 100),
    next: facts.next.map(sharesOf),
  };
}

function sharesOf(parts: readonly number[]): number[] {
  const all = parts.reduce((sum, part) => sum + part, 0);
  return parts.map((part) => part / all);
}

/**
 * The bets made at each count, in halves of the smallest, with the share of each. At a count that
 * never came the player would have bet as at the nearest one that did.
 */
function betsByCount(staked: ReportCard['staked'], places: number): [number, number][][] {
  const made: number[][] = Array.from({ length: places }, () => []);
  for (const { count, bet } of staked) {
    made[Math.max(0, Math.min(places - 1, count))]!.push(Math.max(SMALLEST, Math.round(2 * bet)));
  }
  const there = made.flatMap((bets, place) => (bets.length > 0 ? [place] : []));
  return made.map((_, place) => {
    const nearest = there.reduce((one, other) =>
      Math.abs(other - place) < Math.abs(one - place) ? other : one,
    );
    const bets = made[nearest]!;
    return [...new Set(bets)].map((bet) => [
      bet,
      bets.filter((other) => other === bet).length / bets.length,
    ]);
  });
}
