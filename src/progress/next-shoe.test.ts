import { describe, expect, test } from 'vitest';
import { decksOf, type Card } from '../engine/card.ts';
import { seededRandom, shuffle } from '../engine/shuffle.ts';
import { findLevel, LEVELS, type Level, type SkillLine } from './levels.ts';
import { comingUpIn, missingIn, nextShoe } from './next-shoe.ts';
import { LONGEST_WAIT, newReportCard, type ReportCard } from './report-card.ts';
import { withSkills } from './testing/notes.ts';

const SEVEN = findLevel(7);
const EIGHT = findLevel(8);
const ALL = decksOf(2);

/** A card with this many hands, on which everything has come up but these. */
function without(level: Level, hands: number, ...missing: SkillLine[]): ReportCard {
  const card = withSkills(level, newReportCard());
  card.hands = hands;
  for (const line of missing) card.skills[line] = { right: 0, asked: 0 };
  return card;
}

/** Two decks with one card burned, then these, and the rest as it comes. */
function shoeWith(ranks: string): Card[] {
  const rest = shuffle(ALL, seededRandom(1964));
  const take = (rank: string) =>
    rest.splice(
      rest.findIndex((card) => card.rank === rank),
      1,
    )[0]!;
  const wanted = ranks.split(' ').map((rank) => take(rank));
  return [take('9'), ...wanted, ...rest];
}

describe('what a level still has to ask', () => {
  test('is what hasn’t come up yet, once no help with it is there by itself any more', () => {
    const missing = without(EIGHT, 12, 'count-based plays', 'raised bets');
    // In the level's own order.
    expect(missingIn(EIGHT, missing)).toEqual(['raised bets', 'count-based plays']);
    // Before that, what comes up may not count: see `helpedHands`.
    expect(missingIn(EIGHT, { ...missing, hands: 11 })).toEqual([]);
    expect(missingIn(EIGHT, { ...missing, hands: 60 })).toHaveLength(2);
    expect(missingIn(EIGHT, without(EIGHT, 40))).toEqual([]);
  });

  test('is nothing once the level has stopped waiting for it, or where it never picks a shoe', () => {
    const missing = without(EIGHT, LONGEST_WAIT - 1, 'true counts');
    expect(missingIn(EIGHT, missing)).toEqual(['true counts']);
    expect(missingIn(EIGHT, { ...missing, hands: LONGEST_WAIT })).toEqual([]);
    expect(LEVELS.filter(({ picksShoes }) => picksShoes).map(({ level }) => level)).toEqual([7, 8]);
    for (const level of LEVELS.filter(({ picksShoes }) => !picksShoes)) {
      expect(missingIn(level, { ...missing, hands: 100 })).toEqual([]);
    }
  });
});

describe('what comes up in a shoe', () => {
  /** Only as many hands as this, so that it's known what's in all of them. */
  const short = (level: Level, dealtBeforeShuffle = 0.1): Level => ({
    ...level,
    rules: { ...level.rules, dealtBeforeShuffle },
  });
  // Seats 0 and 1 get theirs before the player, who's in seat 2, then seat 3, and then the dealer.
  const comes = (level: Level, ranks: string, dealt?: number) =>
    [...comingUpIn(shoeWith(ranks), short(level, dealt)).lines].toSorted();
  const traps = (level: Level, ranks: string) => comingUpIn(shoeWith(ranks), short(level)).traps;
  const BOTH = ['count-based plays', 'other count-based plays'];

  test('is insurance at a true count of 3 or more, and not below that', () => {
    // Eight low cards and the ace: plus 7 over two decks.
    expect(comes(EIGHT, '5 4 6 5 A 6 5 4 6 9')).toEqual([...BOTH, 'true counts']);
    expect(comes(EIGHT, '5 4 9 5 A 9 5 9 6 9')).toEqual(['true counts']);
    // Before the count decides on any plays, that hand is only one to divide after.
    expect(comes(SEVEN, '5 4 6 5 A 6 5 4 6 9')).toEqual(['true counts']);
  });

  test('is standing where the chart hits, and hitting where the habit would be to stand', () => {
    // 16 against a 10, a little above zero and then below it.
    expect(comes(EIGHT, '5 9 10 5 10 9 9 6 9 7 10 10 10')).toEqual(['count-based plays']);
    expect(comes(EIGHT, '10 9 10 10 10 10 9 6 10 7 5 5')).toEqual([
      'other count-based plays',
      'true counts',
    ]);
    // 12 against a 3 at plus 3, and at zero.
    expect(comes(EIGHT, '5 6 8 5 3 6 6 4 6 9 10 10 10 10')).toEqual([...BOTH, 'true counts']);
    expect(comes(EIGHT, '10 9 8 10 3 9 9 4 9 9 10 10')).toEqual(['true counts']);
  });

  test('counts the hands where a count-based play would be wrong', () => {
    // An ace at a true count below 3, and at 3.
    expect(traps(EIGHT, '5 4 9 5 A 9 5 9 6 9')).toBe(1);
    expect(traps(EIGHT, '5 4 6 5 A 6 5 4 6 9')).toBe(0);
    // At plus 5 the tray can be read as two decks or as one and a half, so insuring is fine too.
    expect(traps(EIGHT, '5 4 6 5 A 9 5 9 6 9')).toBe(0);
    // 16 against a 10 below zero, and above it.
    expect(traps(EIGHT, '10 9 10 10 10 10 9 6 10 7 5 5')).toBe(1);
    expect(traps(EIGHT, '5 9 10 5 10 9 9 6 9 7 10 10 10')).toBe(0);
    // 12 against a 3 at zero. Any other hand has nothing to do with it.
    expect(traps(EIGHT, '10 9 8 10 3 9 9 4 9 9 10 10')).toBe(1);
    expect(traps(EIGHT, '5 9 8 10 7 9 9 5 9 10')).toBe(0);
  });

  test('is a raise, once a hand begins at a good count', () => {
    const low = '5 6 5 5 6 6 6 6 6 9 5 9 10 4 5 9 5 4';
    expect(comes(EIGHT, low, 0.1)).not.toContain('raised bets');
    expect(comes(EIGHT, low, 0.3)).toContain('raised bets');
  });

  test('is a true count to work out, which is asked for at the first chance once it’s missing', () => {
    const low = '5 6 5 5 6 6 6 6 6 9 5 9 10 4 5 9 5 4';
    expect(comes(SEVEN, low)).toContain('true counts');
    expect(comes(EIGHT, low)).toContain('true counts');
    expect(comes(SEVEN, '5 9 8 10 7 9 9 5 9 10')).toEqual([]);
    // Not for somebody who's never asked for anything.
    expect(comes({ ...SEVEN, checks: null }, low)).toEqual([]);
  });

  test('is the decks left, early and late, where the level has those on its list', () => {
    const ordinary = '9 8 7 9 8 7 9 9 8 9 9 8 7 9 8 7 9 9 8 9 9 8 7 9 8 7 9 9 8 9 9 8 7 9 8 7';
    // After one hand the dealer shuffles, and before a shuffle it's always the count.
    expect(comes(SEVEN, ordinary, 0.1)).toEqual([]);
    expect(comes(SEVEN, ordinary, 0.3)).toEqual(['decks left early']);
    expect(comes(SEVEN, ordinary, 0.66)).toContain('decks left late');
    expect(comes(EIGHT, ordinary, 0.66)).not.toContain('decks left late');
  });

  test('is what the report card of somebody who plays it right says, in every shoe', () => {
    for (const level of [SEVEN, EIGHT]) {
      const random = seededRandom(77);
      const seen = new Map<SkillLine, number>();
      for (let one = 0; one < 100; one++) {
        for (const line of comingUpIn(shuffle(ALL, random), level).lines) {
          seen.set(line, (seen.get(line) ?? 0) + 1);
        }
      }
      // About one shoe in six has one of the plays, half of them have a raise, and nearly all a count
      // to divide at level 8, where being off by one is wrong.
      const share = (line: SkillLine) => (seen.get(line) ?? 0) / 100;
      expect(share('raised bets')).toBeGreaterThan(0.4);
      expect(share('raised bets')).toBeLessThan(0.6);
      expect(share('true counts')).toBeGreaterThan(level === SEVEN ? 0.1 : 0.9);
      expect(share('true counts') < 0.4).toBe(level === SEVEN);
      expect(share('count-based plays') > 0.08).toBe(level === EIGHT);
      expect(share('other count-based plays') > 0.08).toBe(level === EIGHT);
      // Every shoe has an early and a late part, and only level 7 asks about them.
      const parts = level === SEVEN ? 0.95 : 0;
      expect(share('decks left early')).toBeGreaterThanOrEqual(parts);
      expect(share('decks left late')).toBeGreaterThanOrEqual(parts);
      expect(share('decks left early') > 0).toBe(level === SEVEN);
    }
  });
});

describe('the next shoe', () => {
  test('is an ordinary one, as long as nothing is missing', () => {
    const card = without(EIGHT, 40);
    expect(nextShoe(ALL, seededRandom(3), EIGHT, card)).toEqual(shuffle(ALL, seededRandom(3)));
    const early = without(EIGHT, 11, 'count-based plays');
    expect(nextShoe(ALL, seededRandom(3), EIGHT, early)).toEqual(shuffle(ALL, seededRandom(3)));
  });

  const PLAYS: SkillLine[] = ['count-based plays', 'other count-based plays'];

  test('has what’s missing in it, and is the first one shuffled that does', () => {
    // Seeds where the first one that fits comes soon, but isn't the very first.
    const tries: [Level, SkillLine[], seeds: number[]][] = [
      [SEVEN, ['true counts'], [1, 2]],
      [SEVEN, ['raised bets'], [1, 3]],
      [SEVEN, ['decks left early', 'decks left late', 'true counts'], [4, 5]],
      [EIGHT, ['true counts'], [4, 28]],
      // And here one comes sooner that has the play, but not two hands where one would be wrong.
      [EIGHT, ['count-based plays'], [74, 82]],
      [EIGHT, ['other count-based plays'], [25, 44]],
      [EIGHT, PLAYS, [314, 704]],
      [EIGHT, ['raised bets', 'count-based plays'], [82, 359]],
    ];
    for (const [level, missing, seeds] of tries) {
      const isByTheCount = missing.some((line) => PLAYS.includes(line));
      const fits = (shoe: readonly Card[]) => {
        const comes = comingUpIn(shoe, level);
        // With a count-based play come two hands where one would be wrong.
        return missing.every((line) => comes.lines.has(line)) && (!isByTheCount || comes.traps > 1);
      };
      for (const seed of seeds) {
        const random = seededRandom(seed);
        // It's certain by then that it's this shoe that's picked, but chance has been asked.
        random();
        const shuffled = Array.from({ length: 4 }, () => shuffle(ALL, random));
        const first = shuffled.findIndex(fits);
        expect([seed, missing, first > 0]).toEqual([seed, missing, true]);
        const shoe = nextShoe(ALL, seededRandom(seed), level, without(level, 40, ...missing));
        expect(shoe).toEqual(shuffled[first]);
      }
    }
  });

  test('can be any of those that are left, so nobody knows which one is picked', () => {
    // Ordinary shoes without a good count in them, so that a picked one is always another.
    const plain: number[] = [];
    for (let seed = 1; seed <= 60 && plain.length < 12; seed++) {
      const { lines } = comingUpIn(shuffle(ALL, seededRandom(seed)), SEVEN);
      if (!lines.has('raised bets')) plain.push(seed);
    }
    /** How often the shoe after this many hands is a picked one. */
    const share = (hands: number) => {
      const card = without(SEVEN, hands, 'raised bets');
      const picked = plain.filter((seed, at) => {
        // First a number from 0 to 1, in equal steps, and then what a shuffle takes.
        const random = seededRandom(seed);
        const numbers = [(at + 0.5) / plain.length];
        const shoe = nextShoe(ALL, () => numbers.pop() ?? random(), SEVEN, card);
        const ordinary = shuffle(ALL, seededRandom(seed));
        return shoe.some((one, place) => one !== ordinary[place]);
      });
      return picked.length / plain.length;
    };
    // Four shoes of about five hands each, then three, two, and the last one.
    expect([20, 26, 30, 35, 90].map(share)).toEqual([1 / 4, 1 / 3, 1 / 2, 1, 1]);
  });

  test('gives up after a while, with the one that had the most of it', () => {
    // No shoe ever has a true count to divide for somebody at a level that doesn't ask for it.
    const checks = { ...EIGHT.checks!, trueCount: null };
    const rules = { ...EIGHT.rules, decks: 1 as const, dealtBeforeShuffle: 0.3 };
    const skillLines = ['true counts', 'raised bets'] as const;
    // Shorter ones, because all thousand have to be looked at.
    const never = { ...EIGHT, rules, checks, skillLines };
    const card = without(EIGHT, 40, 'true counts', 'raised bets');
    let drawn = 0;
    const random = seededRandom(4);
    const shoe = nextShoe(
      decksOf(1),
      () => {
        drawn += 1;
        return random();
      },
      never,
      card,
    );
    // The first one that has as much as there ever is.
    const again = seededRandom(4);
    again();
    let first = shuffle(decksOf(1), again);
    for (let more = 1; more < 50 && !comingUpIn(first, never).lines.has('raised bets'); more++) {
      first = shuffle(decksOf(1), again);
    }
    expect(comingUpIn(shoe, never).lines.has('raised bets')).toBe(true);
    expect(shoe).toEqual(first);
    // One to say whether it's this shoe, and 51 for each time they're shuffled.
    expect(drawn).toBe(1 + 1_000 * 51);
  });

  test('is only shuffled when the cards ran out in the middle of a hand', () => {
    const rest = ALL.slice(0, 90);
    const card = without(EIGHT, 40, 'count-based plays');
    expect(nextShoe(rest, seededRandom(6), EIGHT, card)).toEqual(shuffle(rest, seededRandom(6)));
  });
});
