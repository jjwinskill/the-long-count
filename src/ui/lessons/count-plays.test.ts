import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { act } from '../../engine/act.ts';
import { RANKS, type Rank } from '../../engine/card.ts';
import { RENO } from '../../engine/rules.ts';
import { cardsToShuffle, openTable, type Table } from '../../engine/table.ts';
import { findLevel } from '../../progress/levels.ts';
import { SCENES } from '../../story/scenes.ts';
import { wrongText } from '../levels/words.ts';
import { ranksIn, stack } from '../game/playing.ts';
import { PARTS } from '../levels/parts.ts';
import { COUNT_PLAY_LINES } from './lesson.ts';
import { LESSONS } from './lessons.ts';
import { sentencesIn, textsIn } from './problems.ts';
import { inDigits } from './testing/numbers.ts';

/**
 * A sentence that's true of one hand gets taken for a rule. So everything that's said about the five
 * plays that go by the count is held here against all of them, at every count there is, and not only
 * against the hand it's said about. The numbers come from the published list, as it's written down in
 * docs/research/, and not from the game's own.
 */

const MATH = readFileSync('docs/research/counting-math.md', 'utf8');
/** `'16 10'` is 0: stand on 16 against a 10 from there on. Insurance has a name of its own. */
const PUBLISHED = new Map(
  MATH.split('\n| Play | Published |')[1]!
    .split('\n\n')[0]!
    .split('\n')
    .flatMap((line): [string, number][] => {
      const [, play, from] = /^\| (?:Stand on |Take )(.+?) \| ([+-]?\d+) \|/.exec(line) ?? [];
      return play ? [[play.replace(' against ', ' '), Number(from)]] : [];
    }),
);

/** What's hit by the chart, hand by hand: 12 against a 2 or a 3, and 13 to 16 from a 7 on. */
const standsByTheChart = (total: number, against: number) =>
  total >= 17 || (total >= 13 && against <= 6) || (total === 12 && against >= 4 && against <= 6);

/** What's right for a hard hand, by the published list alone. */
function rightFor(total: number, against: number, trueCount: number): 'hit' | 'stand' {
  const from = PUBLISHED.get(`${total} ${against}`);
  if (from !== undefined && trueCount >= from) return 'stand';
  return standsByTheChart(total, against) ? 'stand' : 'hit';
}

const COUNTS = Array.from({ length: 41 }, (_, at) => at - 20);

test('the published list is the five plays that were decided on, each with its number', () => {
  expect([...PUBLISHED]).toEqual([
    ['insurance', 3],
    ['16 10', 0],
    ['15 10', 4],
    ['12 3', 2],
    ['12 2', 3],
  ]);
});

/** What one sentence says about a play: from which count on, or below which, and what to do then. */
interface Claim {
  hand: string;
  play: 'hit' | 'stand' | 'insure' | 'no insurance';
  counts: (trueCount: number) => boolean;
}

const at = (sign: string | undefined, number: string | undefined) =>
  sign ? (/plus/i.test(sign) ? 1 : -1) * Number(number) : 0;
const S = '(?:(plus|minus) (\\d+)|0)';
/** What each way to say it comes to. `about` is the hand on the table, for a sentence without one. */
const WAYS: readonly [words: string, claims: (read: string[], about: string) => Claim[]][] = [
  // From a count on, and so not before it: whoever takes it for a rule takes it for both.
  [`from a true ${S} up, stand`, ([, sign, n], about) => both(about, at(sign, n))],
  [
    `at a true ${S} or more, the count overrules it`,
    ([, sign, n], about) => both(about, at(sign, n)),
  ],
  ['below 0, hit (\\d+) against an? (\\d+)', ([, hand, mine]) => both(`${hand} ${mine}`, 0)],
  ['below 0 it’s a hit', (_, about) => both(about, 0)],
  [
    `stand on an? hard (\\d+) against an? (\\d+) too, once it’s ${S}`,
    ([, hand, mine, sign, n]) => both(`${hand} ${mine}`, at(sign, n)),
  ],
  [`it takes ${S} to stand on (\\d+)`, ([, sign, n, hand]) => both(`${hand} 10`, at(sign, n))],
  [
    `against an? (\\d+), stand from ${S} up`,
    ([, mine, sign, n]) => both(`12 ${mine}`, at(sign, n)),
  ],
  [`^${S} is enough there`, ([, sign, n], about) => [both(about, at(sign, n))[0]!]],
  [
    `so it’s a true ${S}\\. stand on (\\d+) against an? (\\d+)`,
    ([, sign, n, hand, mine]) => [both(`${hand} ${mine}`, at(sign, n))[0]!],
  ],
  [`against an? (\\d+) it takes ${S}`, ([, mine, sign, n]) => both(`12 ${mine}`, at(sign, n))],
  [`${S} is for a (\\d+)`, ([, sign, n, mine]) => both(`12 ${mine}`, at(sign, n))],
  [`from ${S} up, take it`, ([, sign, n]) => both('insurance', at(sign, n))],
  [`from a true ${S}, more than one card in 3`, ([, sign, n]) => both('insurance', at(sign, n))],
  [`it takes ${S}\\.$`, ([, sign, n], about) => both(about, at(sign, n))],
  [`below ${S}, it’s still never`, ([, sign, n]) => both('insurance', at(sign, n))],
  // These only go one way: what isn't enough here isn't enough for anything less.
  [`${S} isn’t enough`, ([, sign, n], about) => [both(about, at(sign, n) + 1)[1]!]],
  [
    `this is ${S}\\. (?:against an? \\d+, that’s enough to stand|that’s enough)`,
    ([, sign, n], about) => [both(about, at(sign, n))[0]!],
  ],
];

const both = (hand: string, from: number): Claim[] => [
  {
    hand,
    play: hand === 'insurance' ? 'insure' : 'stand',
    counts: (count) => count >= from,
  },
  {
    hand,
    play: hand === 'insurance' ? 'no insurance' : 'hit',
    counts: (count) => count < from,
  },
];

/** Where a claim isn't so, and at which count. */
function wrongAt({ hand, play, counts }: Claim): string[] {
  const [total, against] = hand.split(' ').map(Number) as [number, number];
  return COUNTS.filter(counts).flatMap((count) => {
    const right =
      hand === 'insurance'
        ? count >= PUBLISHED.get('insurance')!
          ? 'insure'
          : 'no insurance'
        : rightFor(total, against, count);
    return right === play ? [] : [`${hand} at ${count}: ${right}, and not ${play}`];
  });
}

/** What a card is worth in a hand without an ace. */
const worth = (rank: Rank) => Math.min(10, RANKS.indexOf(rank) + 2);

/** Everything said in the lessons of level 8, with the hand on the table then. */
const SAID = PARTS[8]!.before!.flatMap((part) => {
  if (!('lesson' in part)) return [];
  let about = '';
  return LESSONS.get(part.lesson)!.steps.flatMap((step) => {
    if (step.deal) {
      const [one, two] = ranksIn(step.deal.hand);
      const [mine] = ranksIn(step.deal.dealer);
      about = mine === 'A' ? 'insurance' : `${worth(one!) + worth(two!)} ${worth(mine!)}`;
    }
    return textsIn(step).map((text) => ({ text: inDigits(text), about, lesson: part.lesson }));
  });
});

/** What's claimed in a text, and whatever in it has a count and no claim. */
function read(text: string, about: string) {
  const claims: Claim[] = [];
  let rest = text;
  for (const [words, claim] of WAYS) {
    for (const match of text.matchAll(new RegExp(words, 'gi'))) {
      claims.push(...claim([...match], about));
      rest = rest.replace(match[0], '');
    }
  }
  return { claims, rest };
}

describe('every sentence about a play that goes by the count', () => {
  test('is so at every count, for the hand it’s about and for every other one it takes in', () => {
    const wrong = SAID.flatMap(({ text, about, lesson }) =>
      read(text, about).claims.flatMap((claim) =>
        wrongAt(claim).map((where) => `${lesson}: "${text}" ${where}`),
      ),
    );
    expect(wrong).toEqual([]);
    const claimed = SAID.flatMap(({ text, about }) => read(text, about).claims);
    expect(claimed.length).toBeGreaterThan(20);
    // All five come up, each with where it begins and with what's right before that.
    for (const hand of PUBLISHED.keys()) {
      const plays = new Set(claimed.filter((one) => one.hand === hand).map(({ play }) => play));
      expect([hand, plays.size]).toEqual([hand, 2]);
    }
  });

  test('is read here, or it isn’t about when to do something', () => {
    // Only says what the count is, how many decks there are, or what to bet.
    const NO_CLAIM =
      /^(?:Plus|Minus) \d(?:, and| over|\.$)|^Minus \d would’ve been wrong|the true count’s plus \d\.$|^Minus 2 over one and a half is minus 1\.|isn’t your biggest bet|^Well, /i;
    const unread = SAID.flatMap(({ text, about }) =>
      sentencesIn(read(text, about).rest)
        .filter((sentence) => /\b(?:plus|minus) \d|\btrue\b.*\d/i.test(sentence))
        .filter((sentence) => !NO_CLAIM.test(sentence)),
    );
    expect(unread).toEqual([]);
  });

  test('would be noticed if its number were another one', () => {
    let changed = 0;
    for (const { text, about, lesson } of SAID) {
      const { claims } = read(text, about);
      const inCounts = (all: Claim[]) =>
        JSON.stringify(all.map((one) => [one.hand, ...COUNTS.filter(one.counts)]));
      for (const { index, 0: number } of text.matchAll(/(?<=(?:plus|minus) )\d+/gi)) {
        for (const by of [1, -1]) {
          const other = text.slice(0, index) + (+number + by) + text.slice(index + number.length);
          const now = read(other, about).claims;
          // The number wasn't part of what's claimed, such as the count that the hand is at.
          if (inCounts(now) === inCounts(claims)) continue;
          // And what goes only one way is still so a step further that way.
          if (/isn’t enough|is enough|that’s enough|so it’s a true/i.test(text)) continue;
          changed += 1;
          expect([lesson, other, now.flatMap(wrongAt).length > 0]).toEqual([lesson, other, true]);
        }
      }
    }
    expect(changed).toBeGreaterThan(20);
  });
});

test('the list of all five is the published one', () => {
  expect(COUNT_PLAY_LINES.map(({ hand, from }) => [hand.toLowerCase(), from])).toEqual(
    [...PUBLISHED].map(([play, from]) => [
      play.replace(/^(\d+) (\d+)$/, '$1 against $2'),
      from > 0 ? `+${from}` : String(from),
    ]),
  );
});

test('the scene before the lessons says how many there are, and nothing that they’d contradict', () => {
  const said = SCENES.get('the-truce')!
    .panels.flatMap(({ steps }) => steps.flatMap((step) => ('say' in step ? step.say : [])))
    .join(' ');
  expect(inDigits(said)).toContain(
    `There are ${PUBLISHED.size} plays worth learning where the count overrules the chart`,
  );
});

describe('at the table of level 8', () => {
  const level = findLevel(8);

  /** A table where the player has to decide, with exactly one deck left so that the counts are one. */
  function tableWith(hand: string, dealer: string): Table {
    const table = openTable(RENO, level.smallestBet);
    const ranks = [...ranksIn(hand).slice(0, 1), ...ranksIn(dealer).slice(0, 1)];
    const shoe = stack(cardsToShuffle(table), [
      ...ranks,
      ...ranksIn(hand).slice(1, 2),
      '9',
      ...ranksIn(hand).slice(2),
    ]);
    act(table, { type: 'shuffle', shoe });
    act(table, { type: 'sit', seat: 2, cash: 1e6 });
    act(table, { type: 'bet', seat: 2, bet: level.smallestBet });
    act(table, { type: 'deal' });
    for (let more = 2; more < ranksIn(hand).length; more++) act(table, { type: 'hit', seat: 2 });
    return table;
  }

  test('every hard hand, of two cards or more, is graded and explained as the list has it', () => {
    const two = ['10 2', '9 3', '8 4', '7 5', '10 5', '9 6', '8 7', '10 6', '9 7', '10 3', '9 5'];
    const three = ['2 3 7', '5 4 3', '2 3 10', '4 5 6', '6 5 5', '2 4 10', '5 6 2', '3 4 7'];
    let asked = 0;
    for (const hand of [...two, ...three]) {
      for (const dealer of ['2', '3', '4', '5', '6', '7', '8', '9', '10']) {
        const table = tableWith(hand, dealer);
        const total = ranksIn(hand).reduce((sum, rank) => sum + worth(rank), 0);
        const inShoe = table.shoe.length - table.next;
        for (const trueCount of [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6]) {
          // Two decks are left, as near as anybody can tell, and nobody could read it another way.
          expect(Math.round(inShoe / 26)).toBe(4);
          const running = 2 * trueCount;
          const right = rightFor(total, Number(dealer), trueCount);
          const grade = gradePlay(table, right, { running, marks: 'half' });
          expect([hand, dealer, trueCount, grade.rightPlays]).toEqual([
            hand,
            dealer,
            trueCount,
            [right],
          ]);
          asked += 1;
          // What the report card says about the other one has the same number in it.
          const wrong = gradePlay(table, right === 'hit' ? 'stand' : 'hit', {
            running,
            marks: 'half',
          });
          const said = wrongText(
            { hand: 1, note: { type: 'play', grade: wrong, aided: 'no' } },
            level,
          );
          const from = PUBLISHED.get(`${total} ${dealer}`);
          expect(said).toContain(`Right: ${right}`);
          if (from === undefined) expect(said).not.toContain('true count');
          else {
            const number = from > 0 ? `+${from}` : `${from}`;
            expect(said).toContain(
              right === 'stand' ? `was ${number} or more` : `was below ${number}`,
            );
          }
        }
      }
    }
    expect(asked).toBe((two.length + three.length) * 9 * 12);
  });

  test('insurance is right from the published count on, whatever the player has', () => {
    for (const hand of ['10 9', 'A K', '5 6', '8 8', '2 3', 'A A']) {
      const table = tableWith(hand, 'A');
      expect(table.waitingFor).toBe('insurance');
      for (const trueCount of COUNTS) {
        const count = { running: 2 * trueCount, marks: 'half' as const };
        const best = trueCount >= PUBLISHED.get('insurance')!;
        expect([hand, trueCount, gradeInsurance(table, best, count)]).toMatchObject([
          hand,
          trueCount,
          { right: true, best, eitherIsRight: false },
        ]);
      }
    }
  });

  test('a hand with an ace that counts as 11, and a pair of 8s, have none of these plays', () => {
    for (const [hand, play] of [
      ['8 8', 'split'],
      ['A 5', 'hit'],
      ['A 4', 'hit'],
      ['A 2 3', 'hit'],
    ] as const) {
      const table = tableWith(hand, '10');
      for (const trueCount of COUNTS) {
        const count = { running: 2 * trueCount, marks: 'half' as const };
        expect([hand, trueCount, gradePlay(table, play, count).rightPlays]).toEqual([
          hand,
          trueCount,
          [play],
        ]);
      }
    }
  });
});
