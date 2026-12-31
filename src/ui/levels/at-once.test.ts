import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { decision, type Decision } from '../../counting/testing/decision.ts';
import { exactChart, TAUGHT_CHART } from '../../counting/chart.ts';
import { bestPlay } from '../../counting/strategy.ts';
import { cards } from '../../engine/testing/stacked.ts';
import { decksOf, points, type Card } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import { isSoft, total } from '../../engine/hand.ts';
import { whyNot } from '../../engine/why-not.ts';
import { LEVELS, findLevel } from '../../progress/levels.ts';
import { answerAtOnce } from './at-once.ts';

const { rules } = findLevel(3);
const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];
const PLAYS = ['hit', 'stand', 'double', 'split'] as const;

/** Every hand of two, three and four cards that somebody can still do something with. */
function everyHand(): string[] {
  const hands: string[] = [];
  const add = (held: string[], from: number) => {
    if (held.length >= 2 && total(cards(held.join(' '))) < 21) hands.push(held.join(' '));
    if (held.length === 4) return;
    RANKS.slice(from).forEach((rank, at) => add([...held, rank], from + at));
  };
  add([], 0);
  // The faces are tens too, and they have names of their own.
  return [...hands, 'J Q', 'K K', 'J 6', 'A A', 'Q 2'];
}

interface Said {
  words: string;
  hand: Card[];
  dealer: Card;
  answer: Play;
  best: Play;
  /** What the chart would do if the cards, the hands and the money allowed anything. */
  wanted: Play;
  which: string;
}

/** Where something was said about a right play, or nothing about a wrong one. */
const MISPLACED: string[] = [];

/** What's said after every wrong play there is, with money and without, with one hand and with four. */
const ALL: Said[] = everyHand().flatMap((hand) =>
  [...RANKS, 'K'].flatMap((dealer) =>
    [{}, { cash: 0 }, { hands: 4 }].flatMap((more: Partial<Decision>) => {
      // Split aces get one card each and no play, so nobody ever has two of them on a fourth hand.
      if (more.hands && hand === 'A A') return [];
      const table = decision(rules, { hand, dealer, inShoe: 40, ...more });
      return PLAYS.flatMap((play): Said[] => {
        if (whyNot(table, { type: play, seat: 0 }) !== null) return [];
        const grade = gradePlay(table, play, null);
        const words = answerAtOnce({ type: 'play', grade, aided: 'no' });
        // Never where that was right, by the chart that's taught or by the one for exactly one deck.
        const right = [TAUGHT_CHART, exactChart(rules)].map((chart) =>
          bestPlay(table, null, chart),
        );
        if (right.includes(play) !== (words === null)) {
          MISPLACED.push(`${hand} against ${dealer}, ${play}: ${words}`);
        }
        const which = `${hand} against ${dealer}, ${play}: “${words}”`;
        const [shows] = cards(dealer);
        const best = right[0]!;
        const wanted = bestPlay(table, null, TAUGHT_CHART, () => true);
        return words
          ? [{ words, hand: cards(hand), dealer: shows!, answer: play, best, wanted, which }]
          : [];
      });
    }),
  ),
);

/**
 * What a hand is worth, worked out from nothing but the rules of the house, with every rank as likely
 * as any other. It uses nothing of the game's.
 */
const WORTH = [2, 3, 4, 5, 6, 7, 8, 9, 10, 10, 10, 10, 11];

interface Sum {
  sum: number;
  soft: boolean;
}

function plus({ sum, soft }: Sum, card: number): Sum {
  const now = { sum: sum + card, soft: soft || card === 11 };
  if (now.sum <= 21 || !now.soft) return now;
  // Two aces can't both be 11.
  const both = soft && card === 11;
  return { sum: now.sum - 10, soft: both };
}

/** How often the dealer ends on 17 to 21, and on 22 for a bust. */
const dealt = new Map<number, number[]>();
function dealerEnds(shows: number): number[] {
  const known = dealt.get(shows);
  if (known) return known;
  const ends = Array.from({ length: 23 }, () => 0);
  const goOn = (hand: Sum, chance: number, cards: number) => {
    for (const card of WORTH) {
      const isBlackjack = cards === 1 && shows + card === 21;
      // The dealer has looked, so it can't be one any more.
      if (isBlackjack) continue;
      const of = cards === 1 && shows >= 10 ? (shows === 10 ? 12 : 9) : 13;
      const next = plus(hand, card);
      const stops = next.sum > 17 || (next.sum === 17 && !next.soft);
      if (stops) ends[Math.min(22, next.sum)]! += chance / of;
      else goOn(next, chance / of, cards + 1);
    }
  };
  goOn({ sum: shows, soft: shows === 11 }, 1, 1);
  dealt.set(shows, ends);
  return ends;
}

function stand(sum: number, shows: number): number {
  if (sum > 21) return -1;
  return dealerEnds(shows).reduce(
    (worth, chance, end) => worth + chance * (end === 22 ? 1 : Math.sign(sum - end)),
    0,
  );
}

const average = (worth: (card: number) => number) =>
  WORTH.reduce((sum, card) => sum + worth(card), 0) / WORTH.length;

const known = new Map<string, number>();
/** The most that a hand is worth without another bet. */
function playedOut(hand: Sum, shows: number): number {
  if (hand.sum > 21) return -1;
  const key = `${hand.sum} ${hand.soft} ${shows}`;
  const before = known.get(key);
  if (before !== undefined) return before;
  const worth = Math.max(stand(hand.sum, shows), hit(hand, shows));
  known.set(key, worth);
  return worth;
}
const hit = (hand: Sum, shows: number) => average((card) => playedOut(plus(hand, card), shows));
const double = (hand: Sum, shows: number) =>
  2 * average((card) => stand(plus(hand, card).sum, shows));
/** Two hands, each of which can be doubled. Aces get one card each. */
function split(card: number, shows: number): number {
  const one: Sum = { sum: card, soft: card === 11 };
  return (
    2 *
    average((next) => {
      const hand = plus(one, next);
      if (card === 11) return stand(hand.sum, shows);
      return Math.max(playedOut(hand, shows), double(hand, shows));
    })
  );
}

const asSum = (hand: readonly Card[]): Sum => ({ sum: total(hand), soft: isSoft(hand) });

/** What the research says about how often the dealer busts, as it's written down there. */
function bustsBy(): Map<number, number> {
  const text = readFileSync('docs/research/counting-math.md', 'utf8');
  const row = /\| Busts \|(.*)\|/
    .exec(text)![1]!
    .split('|')
    .map((cell) => parseInt(cell));
  return new Map(row.map((percent, at) => [at + 2, percent]));
}

/** The unseen cards that would do this to a hand, as a share of all of them. */
function shareOf({ hand, dealer }: Said, does: (after: Sum) => boolean): number {
  const seen = [...hand, dealer].map(({ rank }) => rank);
  const unseen = decksOf(1).filter(({ rank }) => {
    const at = seen.indexOf(rank);
    if (at >= 0) seen.splice(at, 1);
    return at < 0;
  });
  return unseen.filter((card) => does(plus(asSum(hand), points(card)))).length / unseen.length;
}

/** Everything that's ever given as a reason, and what has to be so whenever it's said. */
const REASONS: readonly [RegExp, (said: Said, found: RegExpExecArray) => boolean][] = [
  [
    /^One card can’t bust 11 or less, so never stop there\.$/,
    (said) =>
      cantBust(said) &&
      total(said.hand) <= 11 &&
      // As a rule: no chart ever stands on one of those, against any card.
      [5, 6, 7, 8, 9, 10, 11].every((sum) => !TAUGHT_CHART.hard[sum]!.includes('S')),
  ],
  [
    /^One card can’t bust it, and (\d+) only wins if the dealer busts\.$/,
    (said, [, sum]) => cantBust(said) && total(said.hand) === Number(sum) && Number(sum) <= 17,
  ],
  [
    /^(\d+) isn’t enough there, and one card can’t bust it\.$/,
    (said, [, sum]) => cantBust(said) && total(said.hand) === Number(sum) && isBetterToHit(said),
  ],
  [
    /^One card can’t bust it, so ((?:soft )?\d+) doubles only against (?:(\d) (or|to) |a )(\d)\.$/,
    (said, [, hand, from, between, to]) => {
      const row = TAUGHT_CHART[isSoft(said.hand) ? 'soft' : 'hard'][total(said.hand)]!;
      // As a rule: against all of those, and nothing else.
      const isOneOf = (shows: number) => shows >= Number(from ?? to) && shows <= Number(to);
      return (
        cantBust(said) &&
        called(said.hand) === hand &&
        isOneOf(points(said.dealer)) &&
        (between !== 'or' || Number(to) === Number(from) + 1) &&
        row.every((cell, at) => /^D/.test(cell) === isOneOf(at + 2))
      );
    },
  ],
  [
    /^Any ten makes it 21, so get twice the bet out there\.$/,
    // As a rule: in this house 11 is doubled against everything.
    ({ hand }) => total(hand) === 11 && TAUGHT_CHART.hard[11]!.every((cell) => cell === 'Dh'),
  ],
  [
    /^10 beats (.+), and any ten makes it 20\.$/,
    ({ hand, dealer }, [, shows]) =>
      total(hand) === 10 &&
      names(dealer) === shows &&
      points(dealer) < 10 &&
      // As a rule: it's doubled against every card that it beats, and no other.
      TAUGHT_CHART.hard[10]!.every((cell, at) => (cell === 'Dh') === at + 2 < 10),
  ],
  [
    /^(.+) is trouble for the dealer, so don’t hit hard (12|13) or more\.$/,
    (said, [, shows, from]) => {
      const against = (sum: number) => TAUGHT_CHART.hard[sum]![points(said.dealer) - 2];
      const stands = [12, 13, 14, 15, 16, 17, 18, 19, 20].filter((sum) => against(sum) === 'S');
      return (
        isTrouble(said, shows!) &&
        stands[0] === Number(from) &&
        stands.length === 21 - Number(from) &&
        // Two 8s are 16 too, and they're split.
        !isEverHit(said.dealer, Number(from))
      );
    },
  ],
  [
    /^(.+) doesn’t bust often, so a hard hand hits until it has 17\.$/,
    (said, [, shows]) =>
      names(said.dealer) === shows!.toLowerCase() &&
      bustsBy().get(points(said.dealer))! <= 26 &&
      hitsTo17(said),
  ],
  [
    /^Only a ten busts it, so 12 stands just against 4, 5 or 6\.$/,
    (said) =>
      total(said.hand) === 12 &&
      WORTH.every((card) => plus(asSum(said.hand), card).sum > 21 === (card === 10)) &&
      TAUGHT_CHART.hard[12]!.every((cell, at) => (cell === 'S') === (at + 2 >= 4 && at + 2 <= 6)),
  ],
  [
    /^Never take a card on hard 17 or more, because most cards bust it\.$/,
    (said) =>
      !isSoft(said.hand) &&
      total(said.hand) >= 17 &&
      shareOf(said, ({ sum }) => sum > 21) > 0.5 &&
      [17, 18, 19, 20].every((sum) => TAUGHT_CHART.hard[sum]!.every((cell) => cell === 'S')) &&
      RANKS.every((rank) => !isEverHit(cards(rank)[0]!, 17)),
  ],
  [
    /^Soft (\d+) already wins more often than it loses there\.$/,
    ({ hand, dealer }, [, sum]) =>
      isSoft(hand) &&
      total(hand) === Number(sum) &&
      stand(Number(sum), points(dealer)) > 0.02 &&
      stand(Number(sum), points(dealer)) > hit(asSum(hand), points(dealer)),
  ],
  [
    /^(.+) is only strong enough for twice the bet against (?:(\d) (or|to) |a )(\d)\.$/,
    (said, [, hand, from, between, to]) =>
      named(said.hand) === hand &&
      isWorseDoubled(said) &&
      (between !== 'or' || Number(to) === Number(from) + 1) &&
      // As a rule: against all of those it's doubled, and this isn't one of them.
      doubledAgainst(said.hand).join() ===
        RANGE.slice(Number(from ?? to) - 2, Number(to) - 1).join(),
  ],
  [
    /^(.+) is never strong enough for twice the bet\.$/,
    (said, [, hand]) =>
      named(said.hand) === hand && isWorseDoubled(said) && doubledAgainst(said.hand).length === 0,
  ],
  [
    /^With a ten, each of them makes 21\.$/,
    ({ hand }) => hand.every((card) => points(card) + 10 === 21),
  ],
  [
    /^Together they’re 16, and an 8 by itself is a better start\.$/,
    ({ hand, dealer }) =>
      total(hand) === 16 &&
      hand.every((card) => points(card) === 8) &&
      isBetterStart(8, 16, points(dealer)),
  ],
  [
    /^Two hands that begin with an? (\d+) do better there than one (\d+)\.$/,
    ({ hand, dealer }, [, card, sum]) =>
      hand.every((one) => points(one) === Number(card)) &&
      total(hand) === Number(sum) &&
      split(Number(card), points(dealer)) > playedOut(asSum(hand), points(dealer)),
  ],
  [
    /^One (\d+) does better there than two hands that begin with a (\d)\.$/,
    ({ hand, dealer }, [, sum, card]) =>
      total(hand) === Number(sum) &&
      hand.every((one) => points(one) === Number(card)) &&
      split(Number(card), points(dealer)) < playedOut(asSum(hand), points(dealer)),
  ],
  [
    /^You have 20 already, and two new hands won’t be as good\.$/,
    ({ hand, dealer }) =>
      total(hand) === 20 && split(10, points(dealer)) / 2 < stand(20, points(dealer)),
  ],
  [
    /^18 is good enough against that, so leave it be\.$/,
    ({ hand, dealer }) =>
      total(hand) === 18 &&
      stand(18, points(dealer)) > 0.3 &&
      stand(18, points(dealer)) > split(9, points(dealer)),
  ],
  [
    /^One (\d+) loses less there than two (\d)s\.$/,
    ({ hand, dealer }, [, sum, card]) => {
      const together = playedOut(asSum(hand), points(dealer));
      return (
        total(hand) === Number(sum) &&
        hand.every((one) => points(one) === Number(card)) &&
        together < 0 &&
        split(Number(card), points(dealer)) < together
      );
    },
  ],
];

/** From 12 on there are two of each, and what's so of one of them isn't of the other. */
function named(hand: readonly Card[]): string {
  if (isSoft(hand)) return `Soft ${total(hand)}`;
  return total(hand) >= 12 ? `Hard ${total(hand)}` : String(total(hand));
}
const RANGE = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
/** What the dealer has to show for this to be doubled, by the chart. An ace is 11. */
function doubledAgainst(hand: readonly Card[]): number[] {
  const row = TAUGHT_CHART[isSoft(hand) ? 'soft' : 'hard'][total(hand)]!;
  return RANGE.filter((shows) => row[shows - 2]!.startsWith('D'));
}
function isWorseDoubled({ hand, dealer }: Said): boolean {
  const shows = points(dealer);
  return (
    !doubledAgainst(hand).includes(shows) &&
    double(asSum(hand), shows) < playedOut(asSum(hand), shows)
  );
}
const called = (hand: readonly Card[]) => `${isSoft(hand) ? 'soft ' : ''}${total(hand)}`;

function cantBust({ hand }: Said): boolean {
  return WORTH.every((card) => plus(asSum(hand), card).sum <= 21);
}
function isTrouble({ dealer }: Said, shows: string): boolean {
  return names(dealer) === shows.toLowerCase() && bustsBy().get(points(dealer))! >= 36;
}
function isBetterToHit({ hand, dealer }: Said): boolean {
  const now = asSum(hand);
  return hit(now, points(dealer)) > stand(now.sum, points(dealer));
}
/** Hitting a hard hand is better than standing, for every one below 17 against this card. */
function hitsTo17({ dealer }: Said): boolean {
  const against = (sum: number) => TAUGHT_CHART.hard[sum]![points(dealer) - 2];
  return [12, 13, 14, 15, 16].every((sum) => against(sum) === 'H') && against(17) === 'S';
}
/** Whether any pair that comes to this much or more gets a card, or a double, against this one. */
function isEverHit(dealer: Card, from: number): boolean {
  const pairs = [6, 7, 8, 9].filter((one) => one * 2 >= from);
  return pairs.some((one) => /^[HD]/.test(TAUGHT_CHART.pair[one]![points(dealer) - 2]!));
}
function isBetterStart(one: number, other: number, shows: number): boolean {
  const worth = (sum: number) => playedOut({ sum, soft: false }, shows);
  return worth(one) > worth(other);
}
function names({ rank }: Card): string {
  const words: Record<string, string> = { A: 'an ace', K: 'a king', Q: 'a queen', J: 'a jack' };
  return words[rank] ?? `${rank === '8' ? 'an' : 'a'} ${rank}`;
}

describe('a word right after a wrong play', () => {
  test('comes after every wrong one, and never where that play is right by either chart', () => {
    expect(MISPLACED).toEqual([]);
  });

  test('says what was right for that hand, by the chart that’s taught', () => {
    // Otherwise nothing below has looked at much.
    expect(ALL.length).toBeGreaterThan(8_000);
    const wrong = ALL.filter(({ words, hand, dealer, best, wanted }) => {
      const [first] = words.split('. ');
      const soft = isSoft(hand) ? 'Soft ' : '';
      const pair = ({ rank }: Card) =>
        rank === 'A' ? 'aces' : points({ rank, suit: '♠' }) === 10 ? 'tens' : `${rank}s`;
      const instead = wanted === best ? '' : `, as you can’t ${wanted} now`;
      const name = best === 'split' ? `A pair of ${pair(hand[0]!)}` : `${soft}${total(hand)}`;
      return first !== `${name} against ${names(dealer)}: ${best}${instead}`;
    });
    expect(wrong.map(({ which }) => which)).toEqual([]);
    const plays = new Set(ALL.map(({ best }) => best));
    expect([...plays].toSorted()).toEqual(['double', 'hit', 'split', 'stand']);
  });

  test('gives a reason that’s true of that hand, against that card, worked out from the rules', () => {
    const problems = ALL.flatMap((said) => {
      const why = said.words.slice(said.words.indexOf('. ') + 2);
      const reasons = REASONS.flatMap(([words, isSo]) => {
        const found = words.exec(why);
        return found ? [isSo(said, found)] : [];
      });
      if (reasons.length !== 1) return [`Nobody has checked ${said.which}`];
      return reasons[0] ? [] : [`It isn’t so: ${said.which}`];
    });
    expect(problems).toEqual([]);
    // Every one of them is really said somewhere, or its check proves nothing.
    const never = REASONS.filter(
      ([words]) => !ALL.some((said) => words.test(said.words.slice(said.words.indexOf('. ') + 2))),
    );
    expect(never.map(([words]) => words.source)).toEqual([]);
  });

  test('is two short sentences at the most', () => {
    const said = new Set([...ALL.map(({ words }) => words), insurance('A 10')!]);
    for (const words of said) {
      const sentences = words.split(/(?<=\.) /);
      expect(sentences.length, words).toBeLessThanOrEqual(2);
      for (const one of sentences) expect(one.split(' ').length, one).toBeLessThanOrEqual(14);
      expect(words.length, words).toBeLessThanOrEqual(LONGEST);
    }
  });

  test('turns down insurance whatever the hand is, and says nothing when the player did', () => {
    for (const hand of ['A 10', '10 9', '5 3', 'A A']) {
      const words = insurance(hand);
      expect(words).toBe(
        'Turn insurance down. It’s a side bet on a ten, and it doesn’t win often enough.',
      );
      expect(insurance(hand, false)).toBeNull();
    }
    // It pays two to one, so it has to win one time in three. That's from one deck, on average.
    const tens = decksOf(1).filter((card) => points(card) === 10).length;
    expect(tens / 52).toBeLessThan(1 / 3);
  });

  test('is only for plays and insurance, and only at the levels where those are being learned', () => {
    const count = { right: false, answer: 1, best: 2 };
    expect(
      answerAtOnce({
        type: 'count-check',
        question: 'running count',
        grade: count,
        rightAnswers: [2],
        extra: false,
        aided: 'no',
      }),
    ).toBeNull();
    const levels = LEVELS.filter(({ answersAtOnce }) => answersAtOnce).map(({ level }) => level);
    expect(levels).toEqual([1, 2, 3]);
    // At all of them it's the same house, which is the one that's been checked above.
    for (const level of levels) expect(findLevel(level).rules).toEqual(rules);
  });
});

/** So much of it fits beside the table in every window. `e2e/livelier.spec.ts` tries one that long. */
const LONGEST = 115;

function insurance(hand: string, take = true): string | null {
  const table = decision(rules, { hand, dealer: 'A', insurance: true, inShoe: 40 });
  return answerAtOnce({ type: 'insurance', grade: gradeInsurance(table, take, null), aided: 'no' });
}
