import { describe, expect, test } from 'vitest';
import { RUNNING_COUNT_BETS } from '../../counting/bets.ts';
import { hiLoValue } from '../../counting/hi-lo.ts';
import { decksOf } from '../../engine/card.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { findLevel } from '../../progress/levels.ts';
import { StandIn } from '../game/stand-in.ts';
import { cardsOf } from './lesson-table.ts';
import { sentencesIn, wordsIn } from './problems.ts';
import { DECKS, decksToCount, HANDS_EACH, MOST_WRONG, RenoTest, SAYS } from './reno-test.ts';
import { RENO_TAKES } from '../levels/words.ts';
import { HANDS, PASS_MARK, type Answer } from './skip-test.ts';
import { inDigits } from './testing/numbers.ts';
import { tableFor } from './table-for.ts';

const LEVEL = tableFor({ kitchen: 'dollars' }, findLevel(5));
const TO_COUNT = DECKS * HANDS_EACH;
const decksFor = (seed: number) => decksToCount(LEVEL, seededRandom(seed));

/** Somebody at the test: how they answer, and everything they've been told. */
interface Taker {
  /** The hand by the chart at this place, from 0. */
  plays?: (right: Answer, at: number) => Answer;
  /** The count after this one, with the right one in hand. */
  counts?: (right: number, at: number, seen: Seen) => number;
  /** The bet in smallest bets, at this count. */
  bets?: (right: number, at: number, seen: Seen) => number;
}
/** What somebody with other habits might go by. */
interface Seen {
  /** The count since the test began, for somebody who never starts again. */
  sinceTheStart: number;
  /** What the last hand brought, all by itself. */
  lastHand: number;
}

function take(seed: number, { plays, counts, bets }: Taker = {}) {
  const stage = new StandIn('full');
  const heard: string[] = [];
  /** What was being said when the pass was handed on. */
  const kept: string[] = [];
  const taking = new RenoTest(stage, {
    level: LEVEL,
    random: seededRandom(seed),
    onPassed: () => kept.push(taking.view.words),
    onPass: () => heard.push('passed'),
    onFail: () => heard.push('failed'),
  });
  const said: string[] = [];
  const decks = decksFor(seed);
  const all = decks.flatMap(({ counts }) => counts);
  const seen: Seen = { sinceTheStart: 0, lastHand: 0 };
  const settle = () => {
    stage.playback.advance(60_000);
    if (said.at(-1) !== taking.view.words) said.push(taking.view.words);
  };
  for (let moves = 0; heard.length === 0; moves++) {
    if (moves > 200) throw new Error('This test has no end.');
    settle();
    const { keys } = taking.view;
    const hand = taking.view.at;
    const at = hand - HANDS.length;
    /** The count before this hand: nothing after a shuffle. */
    const before = at % HANDS_EACH === 0 ? 0 : (all[at - 1] ?? 0);
    switch (keys.type) {
      case 'play':
      case 'insurance': {
        const { right } = HANDS[hand]!;
        const answer = plays?.(right, hand) ?? right;
        if (answer === 'insure' || answer === 'no insurance') taking.insure(answer === 'insure');
        else taking.play(answer);
        break;
      }
      case 'bet': {
        const right = RUNNING_COUNT_BETS.steps.findLast(({ from }) => before >= from)!.bets;
        const wanted = bets?.(before, at, seen) ?? right;
        for (let chips = 0; chips < wanted; chips++) taking.addChip(LEVEL.smallestBet);
        taking.bet();
        break;
      }
      case 'count':
        seen.lastHand = all[at]! - before;
        seen.sinceTheStart += seen.lastHand;
        taking.count(counts?.(all[at]!, at, seen) ?? all[at]!);
        break;
      default:
        taking.next();
    }
  }
  return { heard, kept, said, taking, score: taking.view.score };
}

describe('the decks to count', () => {
  test('are real ones: no card twice, and nobody plays anything but the chart', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const decks = decksFor(seed);
      expect(decks).toHaveLength(DECKS);
      for (const { hands, counts } of decks) {
        expect(hands).toHaveLength(HANDS_EACH);
        const ranks = hands.flatMap(cardsOf);
        for (const rank of new Set(ranks)) {
          const most = decksOf(1).filter((card) => card.rank === rank).length;
          expect(ranks.filter((one) => one === rank).length).toBeLessThanOrEqual(most);
        }
        // The count goes on from hand to hand, to what all of their cards come to.
        expect(counts.at(-1)).toBe(ranks.reduce((sum, rank) => sum + hiLoValue(rank), 0));
        // Nobody is asked about insurance while they count.
        expect(hands.filter(({ dealer }) => dealer.startsWith('A'))).toEqual([]);
      }
    }
  });

  test('are others each time, and good for telling who counts from who doesn’t', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 200; seed++) {
      const decks = decksFor(seed);
      seen.add(JSON.stringify(decks));
      const before = decks.flatMap(({ counts }) => [0, ...counts.slice(0, -1)]);
      const good = before.filter((count) => count > 0).length;
      expect(good).toBeGreaterThanOrEqual(3);
      // Before some shuffle it's high, so whoever goes on with it bets too much.
      const last = decks.slice(0, -1).map(({ counts }) => counts.at(-1)!);
      expect(Math.max(...last)).toBeGreaterThan(1);
      expect(before.length - good).toBeGreaterThanOrEqual(5);
      expect(
        decks.flatMap(({ counts }) => counts).filter((count) => count === 0).length,
      ).toBeLessThan(2);
    }
    expect(seen.size).toBe(200);
  });
});

describe('who gets to Reno', () => {
  const SEEDS = Array.from({ length: 40 }, (_, seed) => seed + 1);
  const passes = (taker: Taker) => SEEDS.filter((seed) => take(seed, taker).heard[0] === 'passed');

  test('everybody who does what Hot Springs asks, with a slip in each part', () => {
    expect(passes({})).toHaveLength(SEEDS.length);
    const slips: Taker = {
      plays: (right, at) => (at === 1 ? 'hit' : at === 6 ? 'hit' : right),
      counts: (right, at) => (at === 4 ? right + 1 : right),
      bets: (right, at) => (at === 3 ? 4 : right > 0 ? 2 : 1),
    };
    expect(passes(slips)).toHaveLength(SEEDS.length);
    expect(MOST_WRONG).toBe(1);
  });

  test('they have it at the moment of the last answer, and nobody else does', () => {
    expect(take(4).kept).toEqual(['That’s my table you learned at, all right. Pack a bag.']);
    expect(take(4, { bets: () => 1 }).kept).toEqual([]);
    expect(take(4, { plays: other }).kept).toEqual([]);
  });

  test('however much they raise: nobody runs out of chips or into half a dollar', () => {
    for (const raise of [2, 5, 20, 40, 100]) {
      // A table that can't take a bet says so by stopping everything.
      const outcome = (seed: number) => {
        try {
          const { heard, taking } = take(seed, { bets: (right) => (right > 0 ? raise : 1) });
          return `${heard[0]} after ${taking.view.at}`;
        } catch (problem) {
          return String(problem);
        }
      };
      const all = SEEDS.concat([93, 201]).map(outcome);
      expect([raise, [...new Set(all)]]).toEqual([raise, ['passed after 21']]);
    }
  });

  test('nobody with a habit instead of a count', () => {
    const habits: Record<string, Taker> = {
      'never raises': { bets: () => 1 },
      'always raises': { bets: () => 2 },
      'raises when the count is bad': { bets: (right) => (right > 0 ? 1 : 2) },
      'says zero every time': { counts: () => 0 },
      'says the same number every time': { counts: () => 1 },
      'has no idea': { counts: (_, at) => [2, -1, 0, 1, -2, 3, 1, 0, -1][at]! },
      'never starts again after a shuffle': { counts: (_, __, seen) => seen.sinceTheStart },
      'only counts the last hand': { counts: (_, __, seen) => seen.lastHand },
      'is one off, always': { counts: (right) => right + 1 },
    };
    for (const [habit, taker] of Object.entries(habits)) {
      expect([habit, passes(taker)]).toEqual([habit, []]);
    }
  });

  test('nobody who doesn’t know the chart, and they find out before they’ve counted anything', () => {
    for (const plays of [
      (right: Answer, at: number) => (at < 3 ? (right === 'hit' ? 'stand' : 'hit') : right),
      (right: Answer): Answer => (right === 'no insurance' ? right : 'stand'),
    ]) {
      const { heard, said, score } = take(1, { plays });
      expect(heard).toEqual(['failed']);
      expect(said.join(' ')).not.toContain('count');
      // By lesson, so that they know what to look at.
      expect(score!.map(({ name }) => name)).toEqual([
        'Hit or stand',
        'Doubling',
        'Aces',
        'Splitting',
        'Insurance',
      ]);
    }
  });

  test('nobody with two wrong in a part, whatever the others were', () => {
    const at =
      (...places: number[]) =>
      (one: number) =>
        places.includes(one);
    const twice = at(2, 7);
    expect(passes({ counts: (right, one) => (twice(one) ? right + 1 : right) })).toEqual([]);
    // Against the count, whichever that is.
    expect(passes({ bets: (right, one) => (twice(one) === right > 0 ? 1 : 2) })).toEqual([]);
  });
});

describe('what’s said', () => {
  test('is two short sentences at the most, and gives the count only once it’s been given wrong', () => {
    const right = take(3).said;
    const wrong = take(3, { counts: (right) => right + 2 }).said;
    for (const text of [...right, ...wrong]) {
      expect(sentencesIn(text).length, text).toBeLessThanOrEqual(2);
      for (const sentence of sentencesIn(text)) expect(wordsIn(sentence)).toBeLessThanOrEqual(14);
    }
    const number = /[+−]\d|\b0\b/;
    expect(right.slice(HANDS.length, -1).filter((text) => number.test(text))).toEqual([]);
    const all = decksFor(3).flatMap(({ counts }) => counts);
    const told = wrong.filter((text) => /go on from there|but now I’ve shuffled/.test(text));
    expect(told).toHaveLength(TO_COUNT - 1);
    for (const [at, text] of told.entries()) {
      const count = all[at]!;
      const said = count > 0 ? `+${count}` : count < 0 ? `−${-count}` : '0';
      expect(text).toMatch(new RegExp(`^It(?:’s| was) \\${said}, `));
      // After the third of every deck it's shuffled, and that's said, but not what it means.
      expect(text.includes('shuffled')).toBe(at % HANDS_EACH === HANDS_EACH - 1);
    }
  });

  test('at the end is how each part went, and what Reno takes', () => {
    const passed = take(5, { counts: (right, at) => (at === 1 ? right + 1 : right) });
    expect(passed.said.at(-1)).toBe('That’s my table you learned at, all right. Pack a bag.');
    expect(passed.score).toEqual([
      { name: 'Hands', right: 12, of: 12, enough: true },
      { name: 'Counts', right: 8, of: 9, enough: true },
      { name: 'Bets', right: 9, of: 9, enough: true },
    ]);
    expect(take(5, { counts: (right) => right + 1 }).said.at(-1)).toBe(
      'Your count was right 0 times out of 9. Reno takes 8.',
    );
    const flat = take(5, { bets: () => 1 });
    expect(flat.said.at(-1)).toMatch(
      /^Your bets were right [456] times out of 9\. Reno takes 8\.$/,
    );
    expect(flat.score!.map(({ enough }) => enough)).toEqual([true, true, false]);
    expect(take(5, { bets: () => 1, counts: () => 0 }).said.at(-1)).toContain(
      'Your count slipped, and your bets with it.',
    );
  });
});

describe('what it’s said to be before it begins', () => {
  test('is as many hands and decks as there are, and about as long as it takes', () => {
    const said = inDigits(RENO_TAKES.join(' '));
    expect(said).toContain(`${HANDS.length} hands to play by the chart.`);
    expect(said).toContain(
      `Then ${TO_COUNT} more where you bet by the count and keep it, through ${DECKS} decks.`,
    );
    // What it takes, in the same words as at the end.
    expect(said).toContain(`${PASS_MARK} have to be right, and nobody says which until the end.`);
    expect(said).toContain(`${TO_COUNT - MOST_WRONG} of each have to be right.`);
    const minutes = Number(/about (\d+) minutes/.exec(said)![1]);
    // As slow as in the lessons: 200 words a minute, and 0.7 seconds for each card that's counted.
    const all = [1, 2, 3, 4, 5].map((seed) => {
      const words = take(seed).said.reduce((sum, text) => sum + wordsIn(text), 0);
      const cards = decksFor(seed).flatMap(({ hands }) => hands.flatMap(cardsOf)).length;
      const presses = HANDS.length + 2 + TO_COUNT * 4;
      // A card every 0.6 seconds, four to a hand by the chart.
      // And the dealer waits a moment before the table is cleared.
      const dealt = 0.6 * (4 * HANDS.length + cards) + 2.6 * TO_COUNT;
      return (0.3 * words + 0.7 * cards + 0.9 * presses + dealt) / 60;
    });
    for (const one of all) expect(Math.abs(one - minutes)).toBeLessThan(1);
  });

  test('and Earl never says that it’s nearly over while there’s more to come', () => {
    expect(SAYS).toHaveLength(HANDS.length);
    expect(SAYS.join(' ')).not.toMatch(/Halfway|Almost|^Two more\.$|Last one\./);
    // Everything else is what he says before level 1.
    expect(SAYS.filter((say, at) => say !== HANDS[at]!.say)).toEqual([
      'Mm-hm. Go on.',
      'Two more of these.',
      'Don’t slow down now.',
      'Last one by the chart.',
    ]);
  });

  test('and whoever plays the hands wrong is told what to look at, and never that it’ll be taught', () => {
    const wrong = (places: number[]): Taker => ({
      plays: (right, at) => (places.includes(at) ? (right === 'hit' ? 'stand' : 'hit') : right),
    });
    const lines = [wrong([1, 8, 11]), { plays: (right: Answer) => other(right) }].map((taker) =>
      take(1, taker).said.at(-1),
    );
    expect(lines).toEqual([
      '9 out of 12. Brush up on doubling and aces, and come back.',
      '0 out of 12. You sure it was my table?',
    ]);
  });
});
const other = (right: Answer): Answer =>
  right === 'no insurance' ? 'insure' : right === 'hit' ? 'stand' : 'hit';

test('nothing helps on the way, and nothing counts before the cards have landed', () => {
  const stage = new StandIn('full');
  const taking = new RenoTest(stage, {
    level: LEVEL,
    random: seededRandom(9),
    onPassed: () => {},
    onPass: () => {},
    onFail: () => {},
  });
  taking.play('stand');
  expect(taking.view).toMatchObject({ at: 0, ready: false });
  for (const { right } of HANDS) {
    expect(taking.view).toMatchObject({
      sign: null,
      score: null,
      words: SAYS[taking.view.at],
    });
    taking.hurry();
    if (right === 'no insurance') taking.insure(false);
    else taking.play(right as 'hit');
  }
  expect(taking.view.keys).toEqual({ type: 'next', name: 'Go on' });
  taking.next();
  // A bet of nothing is no bet, and more than there is can't be bet.
  taking.bet();
  expect(taking.view.keys).toMatchObject({ type: 'bet', bet: 0 });
  for (let chip = 0; chip < 9; chip++) taking.addChip(10_000);
  const { keys } = taking.view;
  expect(keys.type === 'bet' && keys.bet === keys.most && keys.bet > 0).toBe(true);
  taking.clearBet();
  taking.addChip(LEVEL.smallestBet);
  taking.bet();
  expect(taking.view).toMatchObject({ ready: false, running: null, bets: null, cardValues: false });
  taking.count(0);
  taking.hurry();
  expect(taking.view).toMatchObject({ at: 12, ready: true, running: null, cardValues: false });
  // Nothing's left on the table to add up. Whoever didn't count while it was dealt can't do it now.
  expect(stage.given.at(-1)!.type).toBe('round-over');
  expect(taking.view.keys).toMatchObject({ type: 'count', question: 'running count' });
});
