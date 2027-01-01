import { describe, expect, test } from 'vitest';
import { decksOf, type Card, type Rank } from '../engine/card.ts';
import { seededRandom, shuffle } from '../engine/shuffle.ts';
import { findLevel, LEVELS, type Level, type SkillLine } from './levels.ts';
import { comingUpIn, nextShoe, wantedIn } from './next-shoe.ts';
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
  const wanted = ranks.split(' ').map((rank) => take(rank as Rank));
  return [take('9'), ...wanted, ...rest];
}

describe('what the next shoe has to have in it', () => {
  test('is what hasn’t come up yet, once there’s about one shoe to go', () => {
    const missing = without(EIGHT, 34, 'count-based plays', 'raised bets');
    expect(wantedIn(EIGHT, missing)).toEqual(['raised bets', 'count-based plays']);
    // In the level's own order, and not before then: it may still come up by itself.
    expect(wantedIn(EIGHT, { ...missing, hands: 33 })).toEqual([]);
    expect(wantedIn(EIGHT, { ...missing, hands: 60 })).toHaveLength(2);
    expect(wantedIn(EIGHT, without(EIGHT, 40))).toEqual([]);
  });

  test('is nothing once the level has stopped waiting for it, or where it never picks one', () => {
    const missing = without(EIGHT, LONGEST_WAIT - 1, 'true counts');
    expect(wantedIn(EIGHT, missing)).toEqual(['true counts']);
    expect(wantedIn(EIGHT, { ...missing, hands: LONGEST_WAIT })).toEqual([]);
    expect(LEVELS.filter(({ picksShoes }) => picksShoes).map(({ level }) => level)).toEqual([7, 8]);
    for (const level of LEVELS.filter(({ picksShoes }) => !picksShoes)) {
      expect(wantedIn(level, { ...missing, hands: 100 })).toEqual([]);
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
    [...comingUpIn(shoeWith(ranks), short(level, dealt))].toSorted();
  const BOTH = ['count-based plays', 'other count-based plays'];

  test('is insurance at a true count of 3 or more, and not below that', () => {
    // Eight low cards and the ace: plus 7 over two decks.
    expect(comes(EIGHT, '5 4 6 5 A 6 5 4 6 9')).toEqual(BOTH);
    expect(comes(EIGHT, '5 4 9 5 A 9 5 9 6 9')).toEqual([]);
    // Before the count decides on any plays, that hand is only one to divide after.
    expect(comes(SEVEN, '5 4 6 5 A 6 5 4 6 9')).toEqual(['true counts']);
  });

  test('is standing where the chart hits, and hitting where the habit would be to stand', () => {
    // 16 against a 10, a little above zero and then below it.
    expect(comes(EIGHT, '5 9 10 5 10 9 9 6 9 7 10 10 10')).toEqual(['count-based plays']);
    expect(comes(EIGHT, '10 9 10 10 10 10 9 6 10 7 5 5')).toEqual(['other count-based plays']);
    // 12 against a 3 at plus 3, and at zero.
    expect(comes(EIGHT, '5 6 8 5 3 6 6 4 6 9 10 10 10 10')).toEqual(BOTH);
    expect(comes(EIGHT, '10 9 8 10 3 9 9 4 9 9 10 10')).toEqual([]);
  });

  test('is a raise, once a hand begins at a good count', () => {
    const low = '5 6 5 5 6 6 6 6 6 9 5 9 10 4 5 9 5 4';
    expect(comes(EIGHT, low, 0.1)).not.toContain('raised bets');
    expect(comes(EIGHT, low, 0.3)).toContain('raised bets');
  });

  test('is a true count to work out, where the level asks for every one of them', () => {
    const low = '5 6 5 5 6 6 6 6 6 9 5 9 10 4 5 9 5 4';
    expect(comes(SEVEN, low)).toContain('true counts');
    // At level 8 that's left to chance, so nobody can know.
    expect(comes(EIGHT, low)).not.toContain('true counts');
    expect(comes(SEVEN, '5 9 8 10 7 9 9 5 9 10')).toEqual([]);
  });

  test('is what the report card of somebody who plays it right says, in every shoe', () => {
    for (const level of [SEVEN, EIGHT]) {
      const random = seededRandom(77);
      const seen = new Map<SkillLine, number>();
      for (let one = 0; one < 400; one++) {
        for (const line of comingUpIn(shuffle(ALL, random), level)) {
          seen.set(line, (seen.get(line) ?? 0) + 1);
        }
      }
      // About one shoe in six has one of the plays, one in five a true count, and every other a raise.
      const share = (line: SkillLine) => (seen.get(line) ?? 0) / 400;
      expect(share('raised bets')).toBeGreaterThan(0.4);
      expect(share('raised bets')).toBeLessThan(0.6);
      expect(share('true counts') > 0.1).toBe(level === SEVEN);
      expect(share('count-based plays') > 0.08).toBe(level === EIGHT);
      expect(share('other count-based plays') > 0.08).toBe(level === EIGHT);
      // Nobody can know beforehand when the decks left are asked for.
      expect([seen.get('decks left early'), seen.get('decks left late')]).toEqual([
        undefined,
        undefined,
      ]);
    }
  });
});

describe('the next shoe', () => {
  test('is an ordinary one, as long as nothing is missing', () => {
    const card = without(EIGHT, 40);
    expect(nextShoe(ALL, seededRandom(3), EIGHT, card)).toEqual(shuffle(ALL, seededRandom(3)));
    const early = without(EIGHT, 12, 'count-based plays');
    expect(nextShoe(ALL, seededRandom(3), EIGHT, early)).toEqual(shuffle(ALL, seededRandom(3)));
  });

  test('has what’s missing in it, and is the first one shuffled that does', () => {
    const lines: [Level, SkillLine[]][] = [
      [SEVEN, ['true counts']],
      [SEVEN, ['raised bets']],
      [EIGHT, ['count-based plays']],
      [EIGHT, ['other count-based plays']],
      [EIGHT, ['count-based plays', 'other count-based plays', 'raised bets']],
    ];
    for (const [level, missing] of lines) {
      for (let seed = 1; seed <= 12; seed++) {
        const shoe = nextShoe(ALL, seededRandom(seed), level, without(level, 40, ...missing));
        const comes = comingUpIn(shoe, level);
        expect([seed, missing.filter((line) => !comes.has(line))]).toEqual([seed, []]);
        const random = seededRandom(seed);
        let first = shuffle(ALL, random);
        while (!missing.every((line) => comingUpIn(first, level).has(line))) {
          first = shuffle(ALL, random);
        }
        expect(shoe).toEqual(first);
      }
    }
  });

  test('is all of the cards and nothing else, whichever it is', () => {
    const card = without(EIGHT, 40, 'count-based plays');
    const shoe = nextShoe(ALL, seededRandom(8), EIGHT, card);
    const inOrder = (cards: readonly Card[]) =>
      cards.map(({ rank, suit }) => rank + suit).toSorted();
    expect(inOrder(shoe)).toEqual(inOrder(ALL));
  });

  test('gives up after a while, with the one that had the most of it', () => {
    // No two decks ever have a true count to divide for somebody at a level that doesn't ask for it.
    const never = { ...EIGHT, skillLines: ['true counts', 'raised bets'] as const };
    const card = without(EIGHT, 40, 'true counts', 'raised bets');
    let drawn = 0;
    const random = seededRandom(4);
    const shoe = nextShoe(
      ALL,
      () => {
        drawn += 1;
        return random();
      },
      never,
      card,
    );
    expect(comingUpIn(shoe, never).has('raised bets')).toBe(true);
    // 103 numbers for each time they're shuffled.
    expect(drawn).toBe(200 * 103);
  });

  test('is only shuffled when the cards ran out in the middle of a hand', () => {
    const rest = ALL.slice(0, 90);
    const card = without(EIGHT, 40, 'count-based plays');
    expect(nextShoe(rest, seededRandom(6), EIGHT, card)).toEqual(shuffle(rest, seededRandom(6)));
  });
});
