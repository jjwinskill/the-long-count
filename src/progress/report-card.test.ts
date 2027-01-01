import { describe, expect, test } from 'vitest';
import { dollars, type Cents } from '../engine/money.ts';
import { AIDS, type Aid, type AidSetting } from './aids.ts';
import { findLevel, LAST_NIGHT, LEVELS, type Level, type SkillLine } from './levels.ts';
import type { Note } from './note.ts';
import {
  addNote,
  aidsAt,
  aidsToBringBack,
  failedOn,
  finishShoe,
  gradesOf,
  helpedAtFirst,
  isLongEnough,
  isPassed,
  newReportCard,
  playsByAt,
  waitsFor,
  walkOut,
  type ReportCard,
  type Tally,
} from './report-card.ts';
import {
  bet,
  cardWith,
  check,
  EASY,
  insurance,
  play,
  SIXTEEN,
  withSkills,
  type Tried,
} from './testing/notes.ts';

const passes = (level: Level, tried: Tried) =>
  isPassed(withSkills(level, cardWith(level, tried)), level);

/** A copy that later changes don't reach. */
const structuredCopy = (card: ReportCard) => JSON.parse(JSON.stringify(card)) as ReportCard;

/** Goes through these, and says what the card has. */
function cardAfter(level: Level, notes: Note[]) {
  const card = newReportCard();
  for (const note of notes) addNote(card, level, note);
  return card;
}

const asking = (aid: Aid): Note => ({ type: 'aid-asked-for', aid });

describe('the three grades', () => {
  test('pass exactly on the line, and fail one answer below it', () => {
    // Out of 100, so that every pass mark is a whole number of answers.
    const outOf100 = (right: number): [number, number] => [right, 100 - right];
    const lines = LEVELS.map((level) => {
      const { counts, bets, plays } = level.passMarks;
      const mark = (share: number | null) => Math.round(100 * (share ?? 0));
      const onTheLine: Tried = {
        counts: outOf100(mark(counts)),
        bets: outOf100(mark(bets)),
        plays: outOf100(mark(plays)),
      };
      const below = (grade: keyof Tried) =>
        passes(level, { ...onTheLine, [grade]: outOf100(onTheLine[grade]![0] - 1) });
      return [
        level.level,
        passes(level, onTheLine),
        // Where something isn't graded, there's no line to be below.
        counts === null || !below('counts'),
        bets === null || !below('bets'),
        !below('plays'),
      ];
    });
    expect(lines).toEqual(LEVELS.map(({ level }) => [level, true, true, true, true]));
  });

  test('are what the owner decided, but for two at level 7, which has fewer hands to show them in', () => {
    const marks = LEVELS.map(({ passMarks: { counts, bets, plays } }) => [counts, bets, plays]);
    expect(marks).toEqual([
      [null, null, 0.9],
      [0.8, null, 0.9],
      [0.8, null, 0.9],
      [0.9, null, 0.95],
      [0.9, 0.85, 0.95],
      [0.9, 0.85, 0.95],
      [0.92, 0.92, 0.95],
      [0.95, 0.95, 0.98],
      [0.95, 0.95, 0.98],
    ]);
  });

  test('put every kind of count check together, and insurance with the plays', () => {
    const level = findLevel(8);
    const card = cardAfter(level, [
      check(true),
      check(false, 'true count'),
      check(true, 'decks left'),
      check(false, 'decks left'),
      play(level, 'stand', EASY),
      play(level, 'hit', EASY),
      insurance(level, true),
      insurance(level, false),
      insurance(level, false),
    ]);
    expect(gradesOf(card, level)).toMatchObject({
      counts: { right: 2, asked: 4, share: 0.5 },
      plays: { right: 3, asked: 5, share: 0.6 },
    });
  });

  test('are only there where the level has them', () => {
    const graded = (number: number) => {
      const level = findLevel(number);
      const { counts, bets, plays } = gradesOf(cardAfter(level, [bet(level, 8, -5)]), level);
      return [counts, bets, plays].map((grade) => grade !== null);
    };
    expect([1, 4, 5].map(graded)).toEqual([
      [false, false, true],
      [true, false, true],
      [true, true, true],
    ]);
    // Before betting is taught, a bet that would be wrong later isn't.
    const level = findLevel(4);
    expect(cardAfter(level, [bet(level, 8, -5)])).toMatchObject({ hands: 1, wrong: [] });
  });

  test('have nothing wrong where nothing was asked, as on a very short last night', () => {
    const empty = newReportCard();
    expect(gradesOf(empty, LAST_NIGHT)).toMatchObject({
      counts: { share: 1, passed: true },
      bets: { share: 1, passed: true },
      plays: { share: 1, passed: true },
    });
    expect(isPassed(empty, LAST_NIGHT)).toBe(true);
  });

  test('can let a number of wrong counts through, which is one number for the owner to change', () => {
    const now = findLevel(9);
    const tried = (wrong: number): Tried => ({ counts: [16 - wrong, wrong] });
    expect([0, 1].map((wrong) => passes(now, tried(wrong)))).toEqual([true, false]);
    const kinder = { ...now, wrongCountsLetThrough: 1 };
    expect([0, 1, 2].map((wrong) => passes(kinder, tried(wrong)))).toEqual([true, true, false]);
    // It's for counts and nothing else, and one that was asked for isn't let through on top.
    expect(passes(kinder, { bets: [9, 1] })).toBe(false);
    expect(passes(kinder, { plays: [9, 1] })).toBe(false);
    const card = withSkills(kinder, cardWith(kinder, tried(1)));
    addNote(card, kinder, asking('running count'));
    expect(isPassed(card, kinder)).toBe(false);
  });
});

test('one wrong count alone never fails level 8, because it can’t end before 20 have been asked', () => {
  const level = findLevel(8);
  const { checks } = level.length;
  const wrong = (many: number, asked: number) =>
    passes(level, { counts: [asked - many, many], bets: [30, 0], plays: [40, 0] });
  // However long it takes after that. Two are too many for as long as anybody plays there.
  for (let asked = checks; asked < 40; asked++) {
    expect([asked, wrong(1, asked), wrong(2, asked)]).toEqual([asked, true, false]);
  }
  // With one fewer it would have to be all of them.
  expect(wrong(1, checks - 1)).toBe(false);
});

describe('asking for an aid', () => {
  test('costs as much as a wrong answer, in the grade that it helps with', () => {
    const level = findLevel(8);
    const cost = (aid: Aid) => {
      const card = cardWith(level, { counts: [9, 0], bets: [9, 0], plays: [9, 0] });
      addNote(card, level, asking(aid));
      const { counts, bets, plays } = gradesOf(card, level);
      return [counts, bets, plays].map((grade) => grade!.share);
    };
    expect(AIDS.map(cost)).toEqual([
      [0.9, 1, 1],
      [0.9, 1, 1],
      [0.9, 1, 1],
      [1, 0.9, 1],
      [1, 1, 0.9],
    ]);
  });

  test('can be what makes a level fail, and every request counts', () => {
    // 36 right out of 40 is exactly 90%.
    const level = findLevel(4);
    const after = (requests: number) => {
      const card = cardWith(level, { counts: [36, 2] });
      for (let one = 0; one < requests; one++) addNote(card, level, asking('running count'));
      return [isPassed(card, level), gradesOf(card, level).counts!.requests];
    };
    expect([0, 2, 3].map(after)).toEqual([
      [true, 0],
      [true, 2],
      [false, 3],
    ]);
  });
});

describe('the level’s own skill', () => {
  /** The line for one skill after these, as "right of asked". */
  const line = (number: number, skill: SkillLine) => {
    const level = findLevel(number);
    return (...notes: Note[]) => {
      const { right, asked } = cardAfter(level, notes).skills[skill];
      return `${right} of ${asked}`;
    };
  };

  test('is asked for from level 5 on, with nothing that somebody could do without it', () => {
    expect(LEVELS.map(({ skillLines }) => skillLines)).toEqual([
      [],
      [],
      [],
      [],
      ['raised bets'],
      ['true counts', 'raised bets'],
      ['true counts', 'raised bets', 'decks left early', 'decks left late'],
      ['true counts', 'raised bets', 'count-based plays', 'other count-based plays'],
      ['true counts', 'raised bets', 'count-based plays', 'other count-based plays'],
    ]);
  });

  test('takes at least one that came up, and at least half of them right', () => {
    const level = findLevel(6);
    const passesWith = (right: number, asked: number) => {
      const card = withSkills(level, newReportCard());
      card.skills['true counts'] = { right, asked };
      return isPassed(card, level);
    };
    expect(
      [
        [0, 0],
        [1, 1],
        [0, 1],
        [1, 2],
        [1, 3],
        [2, 3],
        [2, 4],
      ].map(([right, asked]) => passesWith(right!, asked!)),
    ).toEqual([false, true, false, true, false, true, true]);
  });

  test('at the count is only the true count, and not the easier questions', () => {
    const counts = line(6, 'true counts');
    expect(counts(check(true, 'true count'), check(false, 'true count'))).toBe('1 of 2');
    expect(counts(check(true), check(true, 'decks left'))).toBe('0 of 0');
  });

  test('at judging the decks left can’t be shown with the same answer every time', () => {
    const level = findLevel(7);
    const answers = (...rightAnswers: number[][]) =>
      [1, 1.5].map((answer) => {
        const card = newReportCard();
        for (const right of rightAnswers) {
          const note = check(right.includes(answer), 'decks left', 'no', { rightAnswers: right });
          addNote(card, level, note);
        }
        const { 'decks left early': early, 'decks left late': late } = card.skills;
        return [early, late].map(({ right, asked }) => `${right} of ${asked}`);
      });
    // One deck is wrong with a full shoe, and one and a half is wrong with half of it gone.
    expect(answers([2], [1.5, 2], [1], [0.5, 1])).toEqual([
      ['0 of 2', '2 of 2'],
      ['1 of 2', '0 of 2'],
    ]);
    // In between either of them is right, and that says nothing.
    expect(answers([1, 1.5])).toEqual([
      ['0 of 0', '0 of 0'],
      ['0 of 0', '0 of 0'],
    ]);
  });

  test('at betting is raising at a good count, and nothing at a bad one', () => {
    for (const [number, good] of [
      [5, 1],
      [6, 2],
      [9, 2],
    ] as const) {
      const level = findLevel(number);
      const bets = line(number, 'raised bets');
      // Never raising is right at every bad count, and says nothing.
      expect(bets(bet(level, 1, good - 1), bet(level, 1, -3), bet(level, 8, -3))).toBe('0 of 0');
      // Twice the smallest is a raise, a dollar less isn't, and there's no upper limit.
      const [twice, less] = [2, 2 - dollars(1) / level.smallestBet];
      const raises = [twice, less, 1, 1_000].map((bets) => bet(level, bets, good));
      expect(bets(...raises)).toBe('2 of 4');
    }
  });

  test('at betting leaves out a count that can fairly be read as good or bad', () => {
    // With 65 cards left, 2 is a true count of 2 by one deck and of 1 by one and a half.
    const level = findLevel(8);
    const either = [1, 2].map((bets) => bet(level, bets, 2, { inShoe: 65 }));
    expect(line(8, 'raised bets')(...either)).toBe('0 of 0');
    expect(cardAfter(level, either).bets).toEqual({ right: 2, asked: 2 });
  });

  test('can’t be shown, and a bet isn’t graded at all, with less than two bets left', () => {
    const level = findLevel(6);
    const after = (cash: Cents) => cardAfter(level, [bet(level, 1, 5, { cash })]);
    const [twice, less] = [2 * level.smallestBet, 2 * level.smallestBet - dollars(1)];
    // The hand still counts, but the only bet there was says nothing about the player.
    const without = after(less);
    expect(without).toMatchObject({ hands: 1, bets: { right: 0, asked: 0 }, wrong: [] });
    expect(without.staked).toHaveLength(1);
    expect(without.skills['raised bets'].asked).toBe(0);
    const enough = after(twice);
    expect(enough.bets).toEqual({ right: 0, asked: 1 });
    expect(enough.skills['raised bets']).toEqual({ right: 0, asked: 1 });
  });

  test('at the plays is where the chart alone is wrong, insurance included', () => {
    const level = findLevel(8);
    const plays = line(8, 'count-based plays');
    // At a true count of 5, a 16 against a 10 stands. Below 0 the chart is right about it.
    expect(plays(play(level, 'stand', SIXTEEN, 5), play(level, 'hit', SIXTEEN, 5))).toBe('1 of 2');
    expect(plays(play(level, 'hit', SIXTEEN, -5), play(level, 'stand', EASY, 5))).toBe('0 of 0');
    expect(plays(insurance(level, true, 5), insurance(level, false, 5))).toBe('1 of 2');
    expect(plays(insurance(level, false, 0), insurance(level, true, 0))).toBe('0 of 0');
    // With a deck and a quarter left, 4 is 3 or more by one reading and less by the other.
    const either = insurance(level, true, 5);
    if (either.type === 'insurance') either.grade.eitherIsRight = true;
    expect(plays(either)).toBe('0 of 0');
    // Before it's been taught, nobody is asked for it.
    const before = findLevel(7);
    const early = cardAfter(before, [play(before, 'hit', SIXTEEN, 5)]);
    expect(early.skills['count-based plays'].asked).toBe(0);
  });

  test('at the plays is also one that isn’t standing on 16 against a 10, whatever the count', () => {
    const level = findLevel(8);
    const others = line(8, 'other count-based plays');
    expect(others(play(level, 'stand', SIXTEEN, 5), play(level, 'hit', SIXTEEN, 5))).toBe('0 of 0');
    // Below 0 it's a hit, so there it's wrong to stand.
    expect(others(play(level, 'hit', SIXTEEN, -5), play(level, 'stand', SIXTEEN, -5))).toBe(
      '1 of 2',
    );
    const FIFTEEN = { hand: '10 5', dealer: '10' };
    expect(others(play(level, 'stand', FIFTEEN, 5), play(level, 'hit', FIFTEEN, 5))).toBe('1 of 2');
    // Everybody hits that at a bad count.
    expect(others(play(level, 'hit', FIFTEEN, -5), play(level, 'stand', EASY, 5))).toBe('0 of 0');
    expect(others(insurance(level, true, 5), insurance(level, false, 5))).toBe('1 of 2');
    expect(others(insurance(level, false, 0))).toBe('0 of 0');
  });

  test('has to be the player’s own: one they asked for help with counts as not shown', () => {
    const level = findLevel(8);
    const skills = cardAfter(level, [
      check(true, 'true count', 'asked for'),
      bet(level, 2, 5, { aided: 'asked for' }),
      play(level, 'stand', SIXTEEN, 5, 'asked for'),
      insurance(level, true, 5, 'asked for'),
    ]).skills;
    expect(level.skillLines.map((name) => skills[name])).toEqual([
      { right: 0, asked: 1 },
      { right: 0, asked: 1 },
      { right: 0, asked: 2 },
      { right: 0, asked: 1 },
    ]);
  });

  test('says nothing yet while an aid is there that goes away later, unless it stays all level', () => {
    const shown = (number: number) => {
      const level = findLevel(number);
      return cardAfter(level, [
        check(true, 'true count', 'always there'),
        bet(level, 2, 5, { aided: 'always there' }),
        play(level, 'stand', SIXTEEN, 5, 'always there'),
        insurance(level, true, 5, 'always there'),
      ]).skills;
    };
    // In level 6 the true count and the bet advice never go away, so there it's all there is.
    expect(shown(6)).toMatchObject({
      'true counts': { right: 1, asked: 1 },
      'raised bets': { right: 1, asked: 1 },
    });
    // Anywhere else they're only there for a while, or have come back after a failed try.
    for (const number of [7, 8, 9]) {
      expect(Object.values(shown(number)).map(({ asked }) => asked)).toEqual(Array(6).fill(0));
    }
  });
});

describe('a count check that doesn’t come after a hand the player bet on', () => {
  test('can only cost, so nobody can collect right answers without playing for them', () => {
    for (const question of ['running count', 'true count', 'decks left'] as const) {
      const after = (right: boolean, extra: boolean) => {
        const note = check(right, question, 'no', { extra, rightAnswers: [2] });
        const { runningCounts, trueCounts, decksLeft, skills, wrong } = cardAfter(findLevel(7), [
          note,
        ]);
        const all = [runningCounts, trueCounts, decksLeft, ...Object.values(skills)];
        const sum = (what: keyof Tally) => all.reduce((total, tally) => total + tally[what], 0);
        return [sum('right'), sum('asked'), wrong.length];
      };
      // The other two kinds of question have a line for the skill as well.
      const both = question === 'running count' ? 1 : 2;
      expect(after(true, true)).toEqual([0, 0, 0]);
      expect(after(false, true)).toEqual([0, both, 1]);
      expect(after(true, false)).toEqual([both, both, 0]);
      expect(after(false, false)).toEqual([0, both, 1]);
    }
  });
});

describe('a shoe that the player walks out on', () => {
  const level = findLevel(8);
  /** Ten answers, of every kind there is, and half of them wrong. */
  const some: Note[] = [true, false].flatMap((right) => [
    bet(level, right ? 2 : 1, 5),
    play(level, right ? 'stand' : 'hit', SIXTEEN, 5),
    insurance(level, right, 5),
    check(right),
    check(right, 'true count'),
    check(right, 'decks left', 'no', { rightAnswers: [2] }),
  ]);
  const add = (card: ReportCard, notes: Note[]) => {
    for (const note of notes) addNote(card, level, note);
  };

  test('only counts for what went wrong in it, and the one before it stays as it was', () => {
    const card = newReportCard();
    add(card, some);
    finishShoe(card);
    const before = structuredCopy(card);
    add(card, some);
    walkOut(card);
    const wrongOnce = (tally: Tally, times = 1) => ({
      right: tally.right,
      asked: tally.asked + times,
    });
    expect(card).toEqual({
      ...before,
      dealt: 4,
      // Of these two hands one bet was wrong, but neither hand counts.
      hands: 2,
      runningCounts: wrongOnce(before.runningCounts),
      trueCounts: wrongOnce(before.trueCounts),
      decksLeft: wrongOnce(before.decksLeft),
      bets: wrongOnce(before.bets),
      plays: wrongOnce(before.plays),
      insurance: wrongOnce(before.insurance),
      skills: {
        ...before.skills,
        'true counts': wrongOnce(before.skills['true counts']),
        'raised bets': wrongOnce(before.skills['raised bets']),
        'decks left early': wrongOnce(before.skills['decks left early']),
        'count-based plays': wrongOnce(before.skills['count-based plays'], 2),
        'other count-based plays': wrongOnce(before.skills['other count-based plays']),
      },
      staked: [...before.staked, ...before.staked],
      wrong: [...before.wrong, ...before.wrong.map(({ hand, note }) => ({ hand: hand + 2, note }))],
    });
  });

  test('has the number of the hand beside each mistake, counted on through every table', () => {
    const card = newReportCard();
    const [good, bad] = [play(level, 'stand', EASY), play(level, 'hit', EASY)];
    const hand = (note: Note) => add(card, [bet(level, 2, 5), note]);
    hand(good);
    hand(bad);
    walkOut(card);
    hand(good);
    finishShoe(card);
    hand(bad);
    walkOut(card);
    // Two hands at this table, after four of which only one counts.
    hand(good);
    hand(bad);
    expect(card.wrong.map(({ hand }) => hand)).toEqual([2, 4, 6]);
    expect([card.dealt, card.hands]).toEqual([6, 3]);
  });

  test('is only ever the last one, however often the player leaves', () => {
    const card = newReportCard();
    add(card, some);
    walkOut(card);
    const once = structuredCopy(card);
    // Sitting down at the next table and getting up again takes nothing more.
    walkOut(card);
    expect(card).toEqual(once);
    expect([card.hands, card.dealt, card.bets]).toEqual([0, 2, { right: 0, asked: 1 }]);
  });

  test('doesn’t bring back the help of the first 20 hands', () => {
    const card = newReportCard();
    for (let hand = 0; hand < 20; hand++) add(card, [bet(level, 1, -5)]);
    walkOut(card);
    expect(card.hands).toBe(0);
    expect(aidsAt(level, [], card.dealt)['play advice']).toBe('on request');
  });
});

describe('the lines that leave out the hands with help', () => {
  test('are the ones where a right answer doesn’t count at first, whatever has come back', () => {
    /** What would show each skill, with its own aid on the table. */
    const shows: Record<SkillLine, (level: Level) => Note> = {
      'true counts': () => check(true, 'true count', 'always there'),
      'raised bets': (level) => bet(level, 2, 5, { aided: 'always there' }),
      // No aid says how many decks are left.
      'decks left early': () => check(true, 'decks left', 'no', { rightAnswers: [2] }),
      'decks left late': () => check(true, 'decks left', 'no', { rightAnswers: [1] }),
      'count-based plays': (level) => play(level, 'stand', SIXTEEN, 5, 'always there'),
      'other count-based plays': (level) => insurance(level, true, 5, 'always there'),
    };
    const helpsWith: Record<Aid, SkillLine[]> = {
      'card values': [],
      'running count': [],
      'true count': ['true counts'],
      'bet advice': ['raised bets'],
      'play advice': ['count-based plays', 'other count-based plays'],
    };
    const seen = new Set<string>();
    for (const level of LEVELS) {
      for (let some = 0; some < 2 ** AIDS.length; some++) {
        const back = AIDS.filter((_, place) => some & (2 ** place));
        const aids = aidsAt(level, back, 0);
        const leftOut = level.skillLines.filter((line) => {
          const helped = AIDS.some(
            (aid) => aids[aid] === 'always' && helpsWith[aid].includes(line),
          );
          const note = shows[line](level);
          return helped && cardAfter(level, [note]).skills[line].asked === 0;
        });
        expect([level.level, back, helpedAtFirst(level, back)]).toEqual([
          level.level,
          back,
          leftOut,
        ]);
        seen.add(leftOut.join());
      }
    }
    // Every mix of the three kinds comes up, and none at all.
    expect(seen.size).toBeGreaterThanOrEqual(8);
  });
});

describe('what went wrong', () => {
  test('is kept with the number of the hand, and nothing that was right is', () => {
    const level = findLevel(8);
    const card = cardAfter(level, [
      bet(level, 1, -5),
      play(level, 'stand', EASY),
      check(true),
      bet(level, 8, -5),
      play(level, 'hit', EASY),
      check(false),
      asking('running count'),
    ]);
    expect(card.wrong.map(({ hand, note }) => [hand, note.type])).toEqual([
      [2, 'bet'],
      [2, 'play'],
      [2, 'count-check'],
    ]);
    expect(card.wrong[1]!.note.grade).toMatchObject({ answer: 'hit', best: 'stand' });
  });

  test('has every bet beside it, in smallest bets, with the count it was made at', () => {
    const level = findLevel(6);
    const card = cardAfter(level, [bet(level, 1, -5), bet(level, 8, 4)]);
    expect(card.staked).toEqual([
      { count: -5, bet: 1 },
      { count: 4, bet: 8 },
    ]);
  });
});

describe('a level', () => {
  /** Exactly enough of everything. */
  const enough = (level: Level) => {
    const { length } = level;
    const card = withSkills(level, newReportCard());
    const allRight = (asked: number) => ({ right: asked, asked });
    card.hands = length.hands;
    card.bets = allRight(length.bets);
    card.plays = allRight(length.plays);
    card.runningCounts = allRight(length.checks);
    return card;
  };

  test('is long enough with exactly enough of everything, and not with one less of anything', () => {
    const level = findLevel(8);
    expect(isLongEnough(enough(level), level)).toBe(true);
    const oneLess = (change: (card: ReturnType<typeof enough>) => void) => {
      const card = enough(level);
      change(card);
      return isLongEnough(card, level);
    };
    expect([
      oneLess((card) => (card.hands -= 1)),
      oneLess((card) => (card.bets.asked -= 1)),
      oneLess((card) => (card.plays.asked -= 1)),
      oneLess((card) => (card.runningCounts.asked -= 1)),
      oneLess((card) => (card.skills['true counts'] = { right: 0, asked: 0 })),
      oneLess((card) => (card.skills['raised bets'] = { right: 0, asked: 0 })),
      oneLess((card) => (card.skills['count-based plays'] = { right: 0, asked: 0 })),
      oneLess((card) => (card.skills['other count-based plays'] = { right: 0, asked: 0 })),
    ]).toEqual(Array(8).fill(false));
    // Whether it was right makes no difference.
    expect(oneLess((card) => (card.skills['count-based plays'] = { right: 0, asked: 1 }))).toBe(
      true,
    );
  });

  test('says what it’s waiting for, by its name', () => {
    const level = findLevel(8);
    expect(waitsFor(newReportCard(), level)).toEqual([
      'hands',
      'checks',
      'bets',
      'plays',
      ...level.skillLines,
    ]);
    const card = enough(level);
    card.bets.asked = 29;
    card.skills['raised bets'].asked = 0;
    expect(waitsFor(card, level)).toEqual(['bets', 'raised bets']);
  });

  test('doesn’t wait for a skill for more than 240 hands, and then nobody fails for want of it', () => {
    const level = findLevel(7);
    const after = (hands: number, late: Tally) => {
      const card = enough(level);
      Object.assign(card, {
        hands,
        plays: { right: 40, asked: 40 },
        bets: { right: 30, asked: 30 },
      });
      card.runningCounts = { right: 10, asked: 10 };
      card.skills['decks left late'] = late;
      return [isLongEnough(card, level), isPassed(card, level)];
    };
    const [never, wrong] = [
      { right: 0, asked: 0 },
      { right: 0, asked: 1 },
    ];
    expect(after(239, never)).toEqual([false, false]);
    expect(after(240, never)).toEqual([true, true]);
    // Having it wrong is something else.
    expect(after(240, wrong)).toEqual([true, false]);
    // Everything else is still waited for, because that's up to the player.
    const card = enough(level);
    card.hands = 1_000;
    card.bets.asked = 29;
    expect(isLongEnough(card, level)).toBe(false);
  });

  test('waits for no skill once a grade isn’t good enough, where the shoes are picked for it', () => {
    const missing = (number: number, change: Partial<ReturnType<typeof enough>> = {}) => {
      const level = { ...findLevel(number), skillLines: ['true counts', 'raised bets'] as const };
      const card = Object.assign(enough(level), change);
      card.skills['true counts'] = { right: 0, asked: 0 };
      return [waitsFor(card, level), failedOn(card, level)];
    };
    const badBets = { bets: { right: 10, asked: 30 } };
    // They have to try again whatever came of it, and nobody has it wrong who was never asked.
    expect(missing(7, badBets)).toEqual([[], ['bets']]);
    expect(missing(8, { plays: { right: 30, asked: 40 } })).toEqual([[], ['plays']]);
    // With everything good so far, it's waited for, and until then it isn't a pass.
    expect(missing(7)).toEqual([['true counts'], ['true counts']]);
    // Nobody gets to the end any sooner by it.
    expect(missing(7, { ...badBets, hands: 39 })).toEqual([['hands', 'true counts'], ['bets']]);
    // Where nobody picks a shoe it's as it was.
    expect(missing(6, badBets)).toEqual([['true counts'], ['bets']]);
    // And one that was asked for, and was wrong, is still said.
    const level = findLevel(7);
    const card = Object.assign(enough(level), badBets);
    card.skills['decks left late'] = { right: 0, asked: 1 };
    expect(failedOn(card, level)).toEqual(['bets', 'decks left late']);
  });

  test('counts every kind of check, and insurance as a play', () => {
    const level = findLevel(8);
    const card = enough(level);
    card.runningCounts.asked -= 2;
    card.trueCounts.asked = 1;
    card.decksLeft.asked = 1;
    card.plays.asked -= 1;
    card.insurance.asked = 1;
    expect(isLongEnough(card, level)).toBe(true);
  });

  test('doesn’t wait for what it never asks', () => {
    for (const level of [findLevel(1), findLevel(3)]) {
      const card = enough(level);
      card.bets.asked = 0;
      if (!level.checks) card.runningCounts.asked = 0;
      expect(isLongEnough(card, level)).toBe(true);
    }
  });
});

describe('an aid that comes back', () => {
  test('is the one tied to the grade that failed, and no other', () => {
    const level = findLevel(8);
    const good: Tried = { counts: [100, 0], bets: [100, 0], plays: [100, 0] };
    const after = (change: Tried) => {
      const card = withSkills(level, cardWith(level, { ...good, ...change }));
      return aidsToBringBack(card, level);
    };
    expect(after({})).toEqual([]);
    expect(after({ counts: [90, 10] })).toEqual(['running count']);
    expect(after({ bets: [90, 10] })).toEqual(['bet advice']);
    expect(after({ plays: [90, 10] })).toEqual(['play advice']);
    expect(after({ counts: [9, 1], plays: [9, 1] })).toEqual(['running count', 'play advice']);
  });

  test('after a failed count is for whatever went wrong with it: counting, or what comes after', () => {
    const level = findLevel(7);
    const back = (running: Tally, trueCounts: Tally, decksLeft: Tally) => {
      const card = withSkills(level, newReportCard());
      Object.assign(card, { runningCounts: running, trueCounts, decksLeft });
      return aidsToBringBack(card, level);
    };
    const [all, half, none] = [
      { right: 10, asked: 10 },
      { right: 5, asked: 10 },
      { right: 0, asked: 0 },
    ];
    expect(back(half, all, all)).toEqual(['running count']);
    expect(back(all, half, none)).toEqual(['true count']);
    expect(back(all, none, half)).toEqual(['true count']);
    // Asking for the true count says nothing about the running count, and asking for that one does.
    const asks = (aid: Aid) => {
      const card = withSkills(level, newReportCard());
      card.runningCounts = { ...all };
      card.requests[aid] = 5;
      return aidsToBringBack(card, level);
    };
    expect(asks('true count')).toEqual(['true count']);
    expect(asks('running count')).toEqual(['running count']);
    // Exactly enough of the running counts is enough, and one less isn't.
    expect(back({ right: 23, asked: 25 }, half, none)).toEqual(['true count']);
    expect(back({ right: 22, asked: 25 }, half, none)).toEqual(['running count']);
    // Before the true count there's only one thing that can go wrong.
    const early = findLevel(4);
    expect(aidsToBringBack(cardWith(early, { counts: [5, 5] }), early)).toEqual(['running count']);
  });

  test('is also the one tied to the level’s own skill', () => {
    const without = (level: Level) => (skill: SkillLine) => {
      const card = withSkills(level, newReportCard());
      card.skills[skill] = { right: 0, asked: 1 };
      return [failedOn(card, level), aidsToBringBack(card, level)];
    };
    const [seven, eight] = [findLevel(7), findLevel(8)];
    expect(eight.skillLines.map(without(eight))).toEqual([
      [['true counts'], ['true count']],
      [['raised bets'], ['bet advice']],
      [['count-based plays'], ['play advice']],
      [['other count-based plays'], ['play advice']],
    ]);
    expect(seven.skillLines.slice(2).map(without(seven))).toEqual([
      [['decks left early'], ['true count']],
      [['decks left late'], ['true count']],
    ]);
  });

  test('is there for the first 20 hands, and on request after that', () => {
    const settings = (number: number, broughtBack: Aid[], hands: number) =>
      AIDS.map((aid) => aidsAt(findLevel(number), broughtBack, hands)[aid]);
    const [a, o, g]: AidSetting[] = ['always', 'on request', 'gone'];
    expect(settings(9, [], 0)).toEqual([g, g, g, g, g]);
    expect(settings(9, ['bet advice'], 19)).toEqual([g, g, g, a, g]);
    expect(settings(9, ['bet advice'], 20)).toEqual([g, g, g, o, g]);
    // One that's on request anyway is there for a while too.
    expect(settings(7, ['true count'], 0)).toEqual([g, g, a, o, g]);
    // Some do that by themselves, and one that's always there stays.
    expect([19, 20].map((hands) => settings(3, [], hands))).toEqual([
      [a, a, g, g, o],
      [a, o, g, g, o],
    ]);
    expect(settings(2, ['running count'], 20)).toEqual([a, a, g, g, o]);
  });

  test('helps with every hand, where play advice was only for the count-based plays', () => {
    expect(playsByAt(findLevel(8), [])).toBe('count-based plays');
    expect(playsByAt(findLevel(8), ['bet advice'])).toBe('count-based plays');
    expect(playsByAt(findLevel(8), ['play advice'])).toBe('chart and count');
    expect(playsByAt(findLevel(4), ['play advice'])).toBe('chart');
  });
});
