import { describe, expect, test } from 'vitest';
import { follow, newCount, type Count } from '../counting/count.ts';
import { gradeTrueCount } from '../counting/grade.ts';
import { decksOf } from '../engine/card.ts';
import { seededRandom } from '../engine/shuffle.ts';
import { cards } from '../engine/testing/stacked.ts';
import {
  answerCheck,
  canAsk,
  followChecks,
  newChecks,
  questionAfterHand,
  questionBeforeLeaving,
  stripFor,
  type BetweenHands,
  type CheckRules,
  type Checks,
  type Question,
} from './count-check.ts';
import { findLevel, LAST_NIGHT, type SkillLine } from './levels.ts';

const levelAt = (level: number) => (level === LAST_NIGHT.level ? LAST_NIGHT : findLevel(level));
const checksAt = (level: number) => levelAt(level).checks;
const judgingAt = (level: number) => levelAt(level).judging;

/** Someone who has seen these cards, from the shuffle on. */
function countOf(ranks: string, inShoe: number): Count {
  const count = newCount();
  follow(count, { type: 'shuffled', cards: inShoe, cutAfter: 0, faceUp: cards(ranks) });
  return count;
}

/** Between two hands, with this running count and this many cards in the shoe. */
function between(
  running: number,
  inShoe: number,
  { level = 6, shuffleDue = false } = {},
): BetweenHands {
  const ranks = Array<string>(Math.abs(running)).fill(running > 0 ? '5' : 'K');
  return {
    count: countOf(ranks.join(' '), inShoe),
    cards: { inShoe, notInTray: inShoe },
    shuffleDue,
    judging: judgingAt(level),
  };
}

/** What gets asked over many hands, all with the same count and the same cards left. */
function askedOver(
  hands: number,
  rules: CheckRules,
  now: BetweenHands,
  seed = 1964,
  missing: readonly SkillLine[] = [],
) {
  const random = seededRandom(seed);
  const checks = newChecks(rules, random);
  return Array.from({ length: hands }, () =>
    questionAfterHand(checks, rules, now, random, missing),
  );
}

/** How many of each there are. */
function tally(asked: (Question | null)[]) {
  const of = (question: Question | null) => asked.filter((one) => one === question).length;
  return {
    nothing: of(null),
    running: of('running count'),
    true: of('true count'),
    decks: of('decks left'),
  };
}

describe('when the count is asked for', () => {
  test('is after every hand at first, then every other one, and at random moments from level 6', () => {
    // Dividing by one deck changes nothing here, so only the level's own checks come up.
    const quiet = (level: number) =>
      askedOver(12, checksAt(level)!, between(2, 52, { level })).map((one) => one !== null);
    expect(checksAt(1)).toBeNull();
    for (const level of [2, 3, 4]) expect(quiet(level)).toEqual(Array(12).fill(true));
    expect(quiet(5)).toEqual([1, 2, 3, 4, 5, 6].flatMap(() => [false, true]));

    const averages = [6, 7, 8, 9, 10].map((level) => {
      // Level 7 asks for the decks left on top of these, but not with a deck and a quarter to go.
      const inShoe = level === 7 ? 65 : 52;
      const asked = askedOver(30_000, checksAt(level)!, between(1, inShoe, { level }));
      const at = asked.flatMap((one, hand) => (one ? [hand] : []));
      const gaps = at.slice(1).map((hand, index) => hand - at[index]!);
      return {
        average: Math.round((30_000 / at.length) * 10) / 10,
        shortest: Math.min(...gaps),
        longest: Math.max(...gaps),
      };
    });
    const about = (every: number) => ({ average: every, shortest: 1, longest: 2 * every - 1 });
    expect(averages).toEqual([3, 4, 4, 5, 5].map(about));
  });

  test('is always before a shuffle from level 4 on, on top of the others', () => {
    const due = (level: number) => between(1, 40, { level, shuffleDue: true });
    for (const level of [4, 5, 6, 7, 8, 9, 10]) {
      expect(askedOver(200, checksAt(level)!, due(level))).not.toContain(null);
    }
    // At level 5 the check before a shuffle doesn't put off the next one.
    const rules = checksAt(5)!;
    const checks = newChecks(rules, () => 0);
    const ask = (shuffleDue: boolean) =>
      questionAfterHand(checks, rules, between(1, 40, { level: 5, shuffleDue }), () => 0);
    expect([ask(true), ask(false), ask(false), ask(false)]).toEqual([
      'running count',
      'running count',
      null,
      'running count',
    ]);
    // Before level 4 the shuffle changes nothing.
    const early: CheckRules = { ...checksAt(3)!, every: 50 };
    expect(askedOver(5, early, due(3))).toEqual(Array(5).fill(null));
  });

  test('comes at the same moments when the source of chance is the same, and at others when not', () => {
    const rules = checksAt(7)!;
    const asked = (seed: number) => askedOver(60, rules, between(1, 80, { level: 7 }), seed);
    expect(asked(5)).toEqual(asked(5));
    expect(asked(5)).not.toEqual(asked(6));
  });
});

describe('what is asked', () => {
  test('is the true count only where a player who gives the running count would be wrong', () => {
    const wrong: string[] = [];
    let trueCounts = 0;
    for (const level of [6, 7, 8, 9]) {
      const judging = judgingAt(level);
      for (let inShoe = 26; inShoe <= 208; inShoe += 3) {
        for (let running = -12; running <= 12; running++) {
          const now = between(running, inShoe, { level, shuffleDue: true });
          const rules = checksAt(level)!;
          const question = questionAfterHand(
            newChecks(rules, () => 0),
            rules,
            now,
            () => 0,
          );
          const { marks, within } = judging;
          const { right } = gradeTrueCount(running, { running, marks }, now.cards, within);
          if (question === 'true count') trueCounts += 1;
          if ((question === 'true count') === right) {
            wrong.push(`${question} at level ${level}, ${running} with ${inShoe} cards left`);
          }
        }
      }
    }
    expect(wrong).toEqual([]);
    expect(trueCounts).toBeGreaterThan(1000);
  });

  test('is the true count at every chance in levels 6 and 7, and only in turn after that', () => {
    // A running count of 8 with two decks left is a true count of 4.
    const asked = [6, 7, 8, 9].map((level) =>
      tally(askedOver(12_000, checksAt(level)!, between(8, 104, { level }))),
    );
    expect(asked.slice(0, 2)).toEqual([
      { nothing: 0, running: 0, true: 12_000, decks: 0 },
      { nothing: 0, running: 0, true: 12_000, decks: 0 },
    ]);
    // One in four at level 8 and one in five at level 9, less the third that asks for the decks.
    const [eight, nine] = asked.slice(2) as [ReturnType<typeof tally>, ReturnType<typeof tally>];
    expect((eight.true + eight.running + eight.decks) / 12_000).toBeCloseTo(1 / 4, 1);
    expect((nine.true + nine.running + nine.decks) / 12_000).toBeCloseTo(1 / 5, 1);
    // Then it's as often the running count, so that being asked for that one says nothing.
    for (const { true: times, running } of [eight, nine]) {
      expect(times / (times + running)).toBeCloseTo(1 / 2, 1);
    }
    // Before it's been taught, it's never asked.
    expect(tally(askedOver(100, checksAt(5)!, between(8, 104, { level: 5 }))).true).toBe(0);
  });

  /** How many of the checks ask for the decks left. */
  const shareOfDecks = (level: number, running: number, inShoe: number, shuffleDue = false) => {
    const now = between(running, inShoe, { level, shuffleDue });
    const { decks, ...others } = tally(askedOver(24_000, checksAt(level)!, now));
    return decks / (decks + others.running + others.true);
  };

  test('is the decks left in one check out of three from level 8, but never before a shuffle', () => {
    for (const level of [8, 9]) {
      // It's no less often where dividing matters, so that this says nothing either.
      expect(shareOfDecks(level, 1, 52)).toBeCloseTo(1 / 3, 1);
      expect(shareOfDecks(level, 8, 104)).toBeCloseTo(1 / 3, 1);
      expect(shareOfDecks(level, 1, 52, true)).toBe(0);
    }
    expect(shareOfDecks(6, 1, 104)).toBe(0);
  });

  test('is the decks left at level 7 after three hands in five, where the same answer won’t do', () => {
    const after = (inShoe: number, { running = 0, shuffleDue = false } = {}) => {
      const now = between(running, inShoe, { level: 7, shuffleDue });
      const asked = tally(askedOver(24_000, checksAt(7)!, now));
      return { decks: asked.decks / 24_000, others: (asked.running + asked.true) / 24_000 };
    };
    // Only 2, or 1½ and 2, and then only 1, or ½ and 1. It's on top of the others: the count is
    // still asked for after a quarter of the hands that are left.
    for (const inShoe of [104, 85, 58, 45]) {
      const { decks, others } = after(inShoe);
      expect(decks).toBeCloseTo(3 / 5, 2);
      expect(others).toBeCloseTo(1 / 10, 2);
    }
    // Between those one deck is right, and so is one and a half.
    for (const inShoe of [72, 65]) {
      const { decks, others } = after(inShoe);
      expect(decks).toBe(0);
      expect(others).toBeCloseTo(1 / 4, 1);
    }
    // Where dividing matters, that always comes first.
    expect(after(104, { running: 8 })).toEqual({ decks: 0, others: 1 });
    expect(after(104, { shuffleDue: true })).toEqual({ decks: 0, others: 1 });
  });
});

describe('what a level can’t end without', () => {
  /** Chance says yes only to what comes up half of the time, and it's long until the next check. */
  const ask = (
    level: number,
    now: BetweenHands,
    missing: readonly SkillLine[],
    rules: Partial<CheckRules> = {},
    chance = 0.49,
  ) => {
    const checks: Checks = { handsToGo: 9, settled: 0, askedAt: 0 };
    const question = questionAfterHand(
      checks,
      { ...checksAt(level)!, ...rules },
      now,
      () => chance,
      missing,
    );
    return [question, checks.askedAt, checks.handsToGo];
  };

  test('is asked at every other chance, without waiting for a check, and no sooner', () => {
    // A running count of 8 over two decks at level 8, where that's asked for only now and then.
    const divides = between(8, 104, { level: 8 });
    expect(ask(8, divides, ['true counts'])).toEqual(['true count', 8, 8]);
    expect(ask(8, divides, [])).toEqual([null, 0, 8]);
    // At the other half nothing is asked, so that it doesn't mean anything: if it did every time,
    // not being asked would say that the count is close to 0.
    expect(ask(8, divides, ['true counts'], {}, 0.5)).toEqual([null, 0, 8]);
    expect(tally(askedOver(900, checksAt(8)!, divides, 7, ['true counts'])).true).toBeCloseTo(
      900 * (1 / 2 + (1 / 2) * (1 / 4) * (2 / 3) * (1 / 2)),
      -2,
    );
    // And when it's time for a check, the running count is still asked for now and then.
    expect(
      tally(askedOver(900, checksAt(8)!, divides, 7, ['true counts'])).running,
    ).toBeGreaterThan(20);
    expect(ask(8, divides, ['raised bets', 'count-based plays'])).toEqual([null, 0, 8]);
    // With one deck left dividing changes nothing, and the right answer would say nothing either.
    expect(ask(8, between(8, 52, { level: 8 }), ['true counts'])).toEqual([null, 0, 8]);
  });

  test('goes for the decks left too, in the part of the shoe that’s missing', () => {
    const [early, middle, late] = [90, 65, 45].map((inShoe) => between(0, inShoe, { level: 7 }));
    const both = ['decks left early', 'decks left late'] as const;
    expect([early!, middle!, late!].map((now) => ask(7, now, both, {}, 0.99)[0])).toEqual([
      'decks left',
      null,
      'decks left',
    ]);
    expect(ask(7, early!, ['decks left late'], {}, 0.99)[0]).toBeNull();
    expect(ask(7, late!, ['decks left early'], {}, 0.99)[0]).toBeNull();
    // Asking for the decks says nothing about the count, so that hasn't been asked for.
    expect(ask(7, early!, both, {}, 0.99)).toEqual(['decks left', 0, 8]);
    // Before a shuffle it's the count, as always.
    const last = between(0, 45, { level: 7, shuffleDue: true });
    expect(ask(7, last, both)[0]).toBe('running count');
  });

  test('is the count first, when it could be either', () => {
    const now = between(8, 90, { level: 7 });
    expect(ask(7, now, ['decks left early', 'true counts'])[0]).toBe('true count');
    expect(ask(7, now, ['decks left early'])[0]).toBe('decks left');
    // The decks left don't wait for chance: looking at the tray says as much as not being asked.
    expect(ask(7, now, ['decks left early'], {}, 0.99)[0]).toBe('decks left');
  });

  test('is never something that the level doesn’t ask for', () => {
    const now = between(8, 90, { level: 7 });
    const all = ['true counts', 'decks left early'] as const;
    expect(ask(7, now, all, { trueCount: null, decksLeft: null })).toEqual([null, 0, 8]);
    expect(canAsk(checksAt(5)!, now)).toEqual([]);
    expect(canAsk(checksAt(7)!, now)).toEqual(['true counts', 'decks left early']);
  });
});

describe('leaving in the middle of a shoe', () => {
  /** Asks after a hand first, and then as the player gets up. */
  const leave = (level: number, running: number, inShoe: number, chance = 0.4) => {
    const rules = checksAt(level)!;
    const checks = newChecks({ ...rules, every: 50 }, () => 0.99);
    const now = between(running, inShoe, { level });
    return { checks, now, ask: () => questionBeforeLeaving(checks, rules, now, () => chance) };
  };

  test('asks for the count first, wherever a shuffle would', () => {
    expect([7, 8, 9].map((level) => leave(level, 1, 52).ask())).toEqual(
      Array(3).fill('running count'),
    );
    // Before level 4 the shuffle changes nothing, and neither does this.
    expect(leave(3, 1, 52).ask()).toBeNull();
  });

  test('asks for the true count by the same rules as before a shuffle, and never for the decks', () => {
    // A running count of 8 with two decks left. Any number below a third would ask for the decks.
    expect(leave(7, 8, 104, 0.99).ask()).toBe('true count');
    expect([0.2, 0.4, 0.6].map((chance) => leave(9, 8, 104, chance).ask())).toEqual([
      'true count',
      'true count',
      'running count',
    ]);
  });

  test('doesn’t ask twice about the same cards, but does after a question about the decks', () => {
    const { checks, now, ask } = leave(8, 1, 80, 0.99);
    const after = (chance: number) =>
      questionAfterHand(checks, { ...checksAt(8)!, every: 1, atRandom: false }, now, () => chance);
    checks.handsToGo = 1;
    expect(after(0.2)).toBe('decks left');
    checks.handsToGo = 1;
    expect(after(0.9)).toBe('running count');
    expect(ask()).toBeNull();
    // One more card, and there's something to ask about again.
    follow(now.count, { type: 'dealer-dealt', card: cards('5')[0]! });
    expect(ask()).toBe('running count');
    expect(ask()).toBeNull();
    // Right after a shuffle nobody has seen anything.
    followChecks(checks, { type: 'shuffled', cards: 104, cutAfter: 68, faceUp: [] });
    follow(now.count, { type: 'shuffled', cards: 104, cutAfter: 68, faceUp: [] });
    expect(ask()).toBeNull();
    follow(now.count, { type: 'dealer-dealt', card: cards('5')[0]! });
    expect(ask()).toBe('running count');
  });
});

describe('the numbers to choose from', () => {
  test('reach every right answer there can be, in steps that can give it', () => {
    const missing: string[] = [];
    for (const decks of [1, 2, 4, 6] as const) {
      for (let inShoe = 0; inShoe < decks * 52; inShoe++) {
        // No more than this can be out of balance: the cards that are left have to make up for it.
        const most = Math.min(20 * decks, inShoe + 1);
        for (const running of [-most, -7, -1, 0, 1, 7, most]) {
          if (Math.abs(running) > most) continue;
          for (const question of ['running count', 'true count', 'decks left'] as const) {
            const now = between(running, inShoe, { level: 8 });
            const { grade } = answerCheck(
              newChecks(checksAt(8)!, () => 0),
              question,
              0,
              now,
            );
            const { low, high, step } = stripFor(question, decks);
            const fits = Number.isInteger(grade.best / step);
            if (grade.best < low || grade.best > high || !fits) {
              missing.push(`${question} ${grade.best}, ${decks} decks, ${inShoe} cards left`);
            }
          }
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test('always have 0 in them, and go down as far as up for a count', () => {
    const strips = (['running count', 'true count', 'decks left'] as const).map((question) =>
      stripFor(question, 2),
    );
    expect(strips).toEqual([
      { low: -40, high: 40, step: 1 },
      { low: -78, high: 78, step: 1 },
      { low: 0, high: 2, step: 0.5 },
    ]);
  });
});

describe('an answer', () => {
  const rules = checksAt(8)!;
  const start = () => newChecks(rules, () => 0);

  test('to the running count is right only when it is exact', () => {
    const now = between(-3, 80, { level: 8 });
    const right = answerCheck(start(), 'running count', -3, now);
    expect(right).toEqual({
      question: 'running count',
      grade: { right: true, answer: -3, best: -3 },
      rightAnswers: [-3],
      division: null,
      again: null,
    });
    const wrong = [-4, -2, 3].map((answer) => answerCheck(start(), 'running count', answer, now));
    expect(wrong.map(({ grade }) => grade.right)).toEqual([false, false, false]);
  });

  test('to the true count can be any that is fair, and says how the game got its own', () => {
    // 7 divided by 2 decks is 3.5, and rounded down it's 3. Through level 7, one off is fine.
    const strict = answerCheck(start(), 'true count', 3, between(7, 104, { level: 8 }));
    expect(strict).toMatchObject({
      grade: { right: true, best: 3 },
      rightAnswers: [3],
      division: { running: 7, decksLeft: 2 },
      again: null,
    });
    const kind = (answer: number) =>
      answerCheck(start(), 'true count', answer, between(7, 104, { level: 7 }));
    expect(kind(4).rightAnswers).toEqual([2, 3, 4]);
    expect([1, 2, 3, 4, 5].map((answer) => kind(answer).grade.right)).toEqual([
      false,
      true,
      true,
      true,
      false,
    ]);
  });

  test('to the decks left can be either of two half decks when the tray is between them', () => {
    const now = (inShoe: number) => between(5, inShoe, { level: 8 });
    const judged = (inShoe: number, answer: number) =>
      answerCheck(start(), 'decks left', answer, now(inShoe));
    expect(judged(65, 1).rightAnswers).toEqual([1, 1.5]);
    expect([1, 1.5, 2].map((answer) => judged(65, answer).grade.right)).toEqual([
      true,
      true,
      false,
    ]);
    // It says nothing about the count, so there are no cards to go through.
    expect(judged(104, 1)).toEqual({
      question: 'decks left',
      grade: { right: false, answer: 1, best: 2 },
      rightAnswers: [2],
      division: null,
      again: null,
    });
  });
});

describe('the cards after a wrong count', () => {
  const rules = checksAt(8)!;
  const hand = (count: Count, ranks: string) => {
    for (const card of cards(ranks)) follow(count, { type: 'dealer-dealt', card });
  };
  const now = (count: Count): BetweenHands => ({
    count,
    cards: { inShoe: 80, notInTray: 80 },
    shuffleDue: false,
    judging: judgingAt(8),
  });
  const shown = (verdict: ReturnType<typeof answerCheck>) =>
    verdict.again && [
      verdict.again.from,
      ...verdict.again.steps.map(({ card, value, running }) => [card.rank, value, running]),
    ];

  test('are all the ones since the shuffle, in the order they came, with the count beside each', () => {
    const count = countOf('', 104);
    hand(count, '5 K 8 2 6 A');
    const verdict = answerCheck(
      newChecks(rules, () => 0),
      'running count',
      0,
      now(count),
    );
    expect(shown(verdict)).toEqual([
      0,
      ['5', 1, 1],
      ['K', -1, 0],
      ['8', 0, 0],
      ['2', 1, 1],
      ['6', 1, 2],
      ['A', -1, 1],
    ]);
  });

  test('are only the ones since the player last had the count right, or was shown it', () => {
    const checks = newChecks(rules, () => 0);
    const count = countOf('', 104);
    hand(count, '5 6 2');
    expect(answerCheck(checks, 'running count', 3, now(count)).again).toBeNull();
    hand(count, '4 K');
    expect(shown(answerCheck(checks, 'running count', 4, now(count)))).toEqual([
      3,
      ['4', 1, 4],
      ['K', -1, 3],
    ]);
    // Those two have been seen again now, so they don't come back.
    hand(count, '3');
    expect(shown(answerCheck(checks, 'running count', 0, now(count)))).toEqual([3, ['3', 1, 4]]);
  });

  test('come after a wrong true count too, but a right one does not prove the running count', () => {
    const checks = newChecks(rules, () => 0);
    const count = countOf('', 104);
    hand(count, '5 6 2 4');
    // 80 cards are one and a half decks, so 4 becomes 2.
    expect(answerCheck(checks, 'true count', 2, now(count)).again).toBeNull();
    expect(answerCheck(checks, 'decks left', 1.5, now(count)).again).toBeNull();
    hand(count, '3');
    expect(shown(answerCheck(checks, 'true count', 5, now(count)))).toEqual([
      0,
      ['5', 1, 1],
      ['6', 1, 2],
      ['2', 1, 3],
      ['4', 1, 4],
      ['3', 1, 5],
    ]);
    hand(count, 'K');
    expect(shown(answerCheck(checks, 'running count', 5, now(count)))).toEqual([5, ['K', -1, 4]]);
  });

  test('start again after a shuffle, with the cards that were still on the table', () => {
    const checks = newChecks(rules, () => 0);
    const count = countOf('', 104);
    hand(count, '5 6 2 4');
    answerCheck(checks, 'running count', 4, now(count));
    const { settled } = checks;
    followChecks(checks, { type: 'burned' });
    expect([settled, checks.settled]).toEqual([4, 4]);

    const shuffled = { type: 'shuffled', cards: 90, cutAfter: 0, faceUp: cards('K 9 5') } as const;
    follow(count, shuffled);
    followChecks(checks, shuffled);
    hand(count, '2');
    expect(shown(answerCheck(checks, 'running count', 5, now(count)))).toEqual([
      0,
      ['K', -1, -1],
      ['9', 0, -1],
      ['5', 1, 0],
      ['2', 1, 1],
    ]);
  });

  test('come back in the right order at the end of a whole deck, where the count is 0', () => {
    const count = countOf('', 52);
    const deck = decksOf(1);
    for (const card of deck) follow(count, { type: 'dealer-dealt', card });
    const { again } = answerCheck(
      newChecks(rules, () => 0),
      'running count',
      1,
      now(count),
    );
    expect(again!.steps.map(({ card }) => card)).toEqual(deck);
    expect(again!.steps.at(-1)!.running).toBe(0);
  });
});
