import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { seededRandom } from '../engine/shuffle.ts';
import type { Aid } from './aids.ts';
import { findLevel, FINISHED_LEVEL, LAST_NIGHT, LEVELS, type Level } from './levels.ts';
import { newReportCard, type ReportCard } from './report-card.ts';
import {
  FIRST_IN_RENO,
  getUp,
  goOn,
  isWaiting,
  levelOf,
  MATCHSTICKS,
  montageFor,
  newStory,
  note,
  OWN_CASH,
  purseOf,
  shortOf,
  sitDown,
  skipLevel,
  stakeAt,
  startLevelOver,
  storyFromReno,
  wonAt,
  type Story,
} from './story.ts';
import {
  bet,
  cardWith,
  check,
  EASY,
  heatAt,
  play,
  withSkills,
  type Tried,
} from './testing/notes.ts';

const SAM = { name: 'Sam', seed: 1964 };

/** A report card that's long enough for the level to be over, and passes it unless told otherwise. */
function finished(level: Level, change: Tried = {}): ReportCard {
  const card = withSkills(
    level,
    cardWith(level, { counts: [20, 0], bets: [60, 0], plays: [60, 0], ...change }),
  );
  card.hands = 60;
  return card;
}

const BARELY: Tried = { counts: [18, 2], bets: [51, 9], plays: [57, 3] };

/** Sits down at a level, plays it to the end and leaves with this much. */
function playLevel(story: Story, leavesWith: number, change?: Tried): void {
  sitDown(story);
  story.card = finished(levelOf(story), change);
  getUp(story, { cash: dollars(leavesWith), heat: null, handsToGo: 3, midShoe: false });
}

describe('a new game', () => {
  test('begins before level 1, with what the player has of their own', () => {
    const story = newStory(SAM);
    expect(story).toMatchObject({
      name: 'Sam',
      level: 1,
      step: 'lesson',
      at: { part: 0, bookmark: null },
      owes: 0,
      broughtBack: [],
      triesBefore: 0,
      seat: null,
      settings: { heat: true },
    });
    expect(story.cash).toBe(OWN_CASH);
    // It's what level 3 asks for, so nobody has to borrow before they've played for money.
    expect(OWN_CASH).toBe(findLevel(3).minimumCash);
  });

  test('can begin at any level, with the cash that takes', () => {
    const cash = LEVELS.map(({ level }) => newStory(SAM, level).cash / 100);
    expect(cash).toEqual([200, 200, 200, 500, 1_000, 2_000, 5_000, 10_000, 20_000]);
    expect(newStory(SAM, 6)).toMatchObject({ from: 6, level: 6 });
    // The last night isn't one of them yet.
    expect(() => newStory(SAM, 10)).toThrow('no level 10');
  });
});

describe('the steps', () => {
  test('are lesson, table, report card, montage and the next lesson, all the way to Calloway’s', () => {
    const story = newStory(SAM);
    const went: string[] = [];
    for (let step = 0; step < 60 && story.step !== 'the end for now'; step++) {
      went.push(`${story.level} ${story.step}`);
      if (story.step === 'table') {
        story.card = finished(levelOf(story));
        getUp(story, { cash: purseOf(story), heat: null, handsToGo: null, midShoe: false });
      } else goOn(story);
    }
    expect(went).toEqual([
      // Nobody pays for matchsticks, so there's no montage after the first two.
      ...[1, 2].flatMap((level) => [`${level} lesson`, `${level} table`, `${level} report card`]),
      ...[3, 4, 5, 6, 7, 8, 9].flatMap((level) => [
        `${level} lesson`,
        `${level} table`,
        `${level} report card`,
        // By then the next level has begun.
        `${level + 1} montage`,
      ]),
    ]);
    expect(story).toMatchObject({ level: LAST_NIGHT.level, step: 'the end for now' });
    expect(story.cash).toBeGreaterThanOrEqual(LAST_NIGHT.minimumCash);
    // And there it stays.
    goOn(story);
    expect(story.step).toBe('the end for now');
    expect(levelOf(story).level).toBe(9);
  });

  test('wait for the rest of the story once everything that’s finished has been played, and are paid first', () => {
    const story = newStory(SAM, 1);
    const waits: string[] = [];
    for (let step = 0; step < 60 && story.step !== 'the end for now'; step++) {
      if (isWaiting(story, 7)) waits.push(`${story.level} ${story.step}`);
      if (story.step === 'table') {
        story.card = finished(levelOf(story));
        getUp(story, { cash: purseOf(story), heat: null, handsToGo: null, midShoe: false });
      } else goOn(story);
    }
    // Level 8's montage is for level 7, which is finished. The next one belongs to a level that isn't.
    expect(waits).toEqual([
      '8 lesson',
      '8 table',
      '8 report card',
      '9 montage',
      '9 lesson',
      '9 table',
      '9 report card',
      '10 montage',
    ]);
    expect(isWaiting(story, 9)).toBe(true);
    expect(isWaiting(story, 10)).toBe(false);
    // Where nobody says how far it's finished, it's as far as the released story goes.
    const next = { level: FINISHED_LEVEL + 1, step: 'lesson' } as const;
    expect([isWaiting(next), isWaiting({ ...next, level: FINISHED_LEVEL })]).toEqual([true, false]);
    expect(isWaiting({ ...next, step: 'montage' })).toBe(false);
  });

  test('only leave the table by getting up from it', () => {
    const story = newStory(SAM, 6);
    goOn(story);
    expect(story.step).toBe('table');
    goOn(story);
    expect(story.step).toBe('table');
  });

  test('begin every lesson and every montage at its beginning', () => {
    const story = newStory(SAM, 6);
    const there = { part: 2, bookmark: { line: 4 } };
    story.at = { ...there };
    playLevel(story, 2_000);
    goOn(story);
    expect(story).toMatchObject({ step: 'montage', at: { part: 0, bookmark: null } });
    story.at = { ...there };
    goOn(story);
    expect(story).toMatchObject({ step: 'lesson', at: { part: 0, bookmark: null } });
  });
});

describe('a table that’s left before the level is over', () => {
  test('is followed by another one, with the grades, the cash, the heat and the next check', () => {
    const story = newStory(SAM, 7);
    sitDown(story);
    story.seat = { shoe: 1 };
    for (let one = 0; one < 5; one++) note(story, check(false));
    const heat = heatAt('closer');
    getUp(story, { cash: dollars(4_321), heat, handsToGo: 2, midShoe: false });
    expect(story).toMatchObject({
      step: 'table',
      seat: null,
      cash: dollars(4_321),
      heat,
      handsToGo: 2,
      tables: 1,
    });
    expect(story.card.runningCounts).toEqual({ right: 0, asked: 5 });
    expect(wonAt(story)).toBe(dollars(-679));
  });

  test('takes back what was right in a shoe that isn’t over, and then it isn’t enough either', () => {
    const after = (midShoe: boolean) => {
      const story = newStory(SAM, 7);
      sitDown(story);
      story.card = finished(levelOf(story));
      getUp(story, { cash: dollars(5_000), heat: null, handsToGo: null, midShoe });
      const { step, card } = story;
      return [step, card.runningCounts, card.bets, card.plays];
    };
    const none = { right: 0, asked: 0 };
    const all = (asked: number) => ({ right: asked, asked });
    expect(after(false)).toEqual(['report card', all(20), all(60), all(60)]);
    // It has all been one shoe here.
    expect(after(true)).toEqual(['table', none, none, none]);
  });

  test('is the end of the level when enough has been graded, however the player left', () => {
    const story = newStory(SAM, 7);
    playLevel(story, 5_000, { counts: [10, 10] });
    expect(story.step).toBe('report card');
    // So nobody can play on until a failing grade is a passing one.
    goOn(story);
    expect(story).toMatchObject({ level: 7, step: 'lesson', triesBefore: 1 });
  });
});

describe('right counts in a row', () => {
  const answers = (story: Story, all: string) => {
    for (const answer of all) note(story, check(answer === '✓'));
  };

  test('go on at another table, and begin again with another try or another level', () => {
    const story = newStory(SAM, 4);
    sitDown(story);
    answers(story, '✓✓✓✓');
    expect(story.streak).toEqual({ inARow: 4, faster: 1, changed: null });
    getUp(story, { cash: dollars(500), heat: null, handsToGo: 3, midShoe: false });
    expect(story.step).toBe('table');
    answers(story, '✓✓');
    expect(story.streak).toEqual({ inARow: 6, faster: 2, changed: 'faster' });

    startLevelOver(story, { cash: dollars(500), heat: null, handsToGo: 3, midShoe: false });
    goOn(story);
    expect(story).toMatchObject({ level: 4, step: 'table', streak: newStory(SAM).streak });
    answers(story, '✓✓✓');
    playLevel(story, 500);
    goOn(story);
    goOn(story);
    goOn(story);
    expect(story).toMatchObject({ level: 5, step: 'table', streak: newStory(SAM).streak });
  });

  test('are only about counts: a bet, a play or a loan leaves them alone', () => {
    const story = newStory(SAM, 5);
    sitDown(story);
    answers(story, '✓✓✓');
    const streak = { ...story.streak };
    note(story, bet(levelOf(story), 4, -5));
    note(story, play(levelOf(story), 'hit', EASY));
    note(story, { type: 'aid-asked-for', aid: 'running count' });
    note(story, { type: 'bought-in', cash: dollars(200) });
    expect(story.streak).toEqual(streak);
    answers(story, '✕');
    expect(story.streak).toEqual({ inARow: 0, faster: 0, changed: 'slower' });
  });
});

describe('a passed level', () => {
  test('pays for its grades, and moves on with nothing left over from this one', () => {
    const story = newStory(SAM, 6);
    story.broughtBack = ['bet advice'];
    story.triesBefore = 2;
    playLevel(story, 2_150, BARELY);
    expect(montageFor(story)).toBe(dollars(3_000));
    goOn(story);
    expect(story).toMatchObject({
      level: 7,
      step: 'montage',
      paid: dollars(3_000),
      cash: dollars(5_150),
      broughtBack: [],
      triesBefore: 0,
    });
  });

  test('makes up what a bad night cost, and no more than that', () => {
    const story = newStory(SAM, 6);
    playLevel(story, 0, BARELY);
    goOn(story);
    expect(story).toMatchObject({ cash: dollars(5_000), paid: dollars(5_000), owes: 0 });
  });

  test('leaves the player’s own money alone after matchsticks', () => {
    const story = newStory(SAM, 2);
    playLevel(story, 3);
    goOn(story);
    expect(story).toMatchObject({ level: 3, step: 'lesson', cash: OWN_CASH, owes: 0, paid: 0 });
  });

  test('takes the heat along to the next level in the same town, and not to another town', () => {
    const heatAfter = (level: number) => {
      const story = newStory(SAM, level);
      sitDown(story);
      story.card = finished(findLevel(level));
      getUp(story, { cash: story.cash, heat: heatAt('closer'), handsToGo: null, midShoe: false });
      goOn(story);
      return story.heat;
    };
    expect([7, 8].map(heatAfter)).toEqual([heatAt('closer'), null]);
  });
});

describe('a level that the player knows already', () => {
  test('is skipped: they’re exactly where they’d be after passing it, with nothing played or paid', () => {
    const skipped = newStory(SAM);
    skipped.at = { part: 1, bookmark: ['hit'] };
    skipped.known = ['doubling'];
    skipLevel(skipped);
    expect(skipped).toEqual({ ...newStory(SAM), level: 2 });
    const passed = newStory(SAM);
    playLevel(passed, 240);
    goOn(passed);
    const { level, step, at, cash, owes, broughtBack, triesBefore } = passed;
    expect(skipped).toMatchObject({ level, step, at, cash, owes, broughtBack, triesBefore });
    // And level 2 is played like any other.
    playLevel(skipped, 100);
    goOn(skipped);
    expect(skipped).toMatchObject({ level: 3, step: 'lesson', cash: OWN_CASH });
  });

  test('leaves nothing behind from an earlier try, and no pit boss from another town', () => {
    const story = newStory(SAM, 8);
    Object.assign(story, { triesBefore: 2, broughtBack: ['bet advice'], heat: heatAt('closer') });
    skipLevel(story);
    expect(story).toMatchObject({ level: 9, triesBefore: 0, broughtBack: [], heat: null });
  });

  test('can’t be skipped once they’ve sat down', () => {
    const story = newStory(SAM);
    sitDown(story);
    const before = JSON.stringify(story);
    skipLevel(story);
    expect(JSON.stringify(story)).toBe(before);
  });
});

describe('a failed level', () => {
  test('has every lesson again, also the ones that the player seemed to know', () => {
    const story = newStory(SAM);
    story.known = ['doubling'];
    playLevel(story, 100, { plays: [20, 40] });
    expect(story.known).toEqual(['doubling']);
    goOn(story);
    expect(story).toMatchObject({ level: 1, triesBefore: 1, known: [] });
  });

  test('is played again with the aid that’s tied to the failed grade, and the player’s cash', () => {
    const story = newStory(SAM, 8);
    playLevel(story, 12_345, { bets: [50, 10] });
    goOn(story);
    expect(story).toMatchObject({
      level: 8,
      step: 'lesson',
      broughtBack: ['bet advice'],
      triesBefore: 1,
      cash: dollars(12_345),
      owes: 0,
    });
    sitDown(story);
    expect(story.card).toEqual(newReportCard());
    expect([story.startedWith, wonAt(story)]).toEqual([dollars(12_345), 0]);
    expect(story.handsToGo).toBeNull();
    // It's still there after walking away from the first table of the new try.
    getUp(story, { cash: story.cash, heat: null, handsToGo: 1, midShoe: false });
    expect(story).toMatchObject({ broughtBack: ['bet advice'], step: 'table' });
  });

  test('keeps what came back before, until it’s passed', () => {
    const story = newStory(SAM, 8);
    const failOn = (change: Tried): Aid[] => {
      playLevel(story, 10_000, change);
      goOn(story);
      return [...story.broughtBack];
    };
    expect(failOn({ plays: [50, 10] })).toEqual(['play advice']);
    expect(failOn({ counts: [10, 10] })).toEqual(['running count', 'play advice']);
    expect(failOn({ counts: [10, 10] })).toEqual(['running count', 'play advice']);
    expect(failOn({})).toEqual([]);
    expect(story.level).toBe(9);
  });
});

describe('Earl', () => {
  test('lends what’s missing from the minimum cash, to the cent, and never less than nothing', () => {
    const level = findLevel(6);
    const after = [0, 1_999.5, 2_000, 2_500].map((cash) => {
      const story = newStory(SAM, 6);
      story.cash = dollars(cash);
      const short = shortOf(story);
      sitDown(story);
      return [short, story.cash, story.owes, story.startedWith].map((amount) => amount / 100);
    });
    expect(level.minimumCash).toBe(dollars(2_000));
    expect(after).toEqual([
      [2_000, 2_000, 2_000, 2_000],
      [0.5, 2_000, 0.5, 2_000],
      [0, 2_000, 0, 2_000],
      [0, 2_500, 0, 2_500],
    ]);
  });

  test('lends a stake to somebody who goes broke, which is owed and isn’t won', () => {
    const story = newStory(SAM, 6);
    sitDown(story);
    note(story, { type: 'bought-in', cash: stakeAt(findLevel(6)) });
    note(story, { type: 'bought-in', cash: stakeAt(findLevel(6)) });
    expect(story).toMatchObject({ owes: dollars(2_000), lent: dollars(2_000) });
    getUp(story, { cash: dollars(1_500), heat: null, handsToGo: null, midShoe: false });
    // They sat down with $2,000, were lent $2,000, and have $1,500 left.
    expect(wonAt(story)).toBe(dollars(-2_500));
  });

  test('is paid once for each scene, so the next one begins at its beginning', () => {
    const story = newStory(SAM, 3);
    goOn(story);
    // Somewhere in the middle of a word with Earl.
    story.at = { part: 0, bookmark: { scene: 'broke-club', panel: 0, step: 2 } };
    note(story, { type: 'bought-in', cash: dollars(200) });
    expect(story).toMatchObject({ step: 'table', at: { part: 0, bookmark: null }, lent: 200_00 });
  });

  test('stakes 40 smallest bets, which is never more than the level asks for', () => {
    const stakes = LEVELS.map((level) => stakeAt(level) / 100);
    expect(stakes).toEqual([200, 200, 200, 200, 200, 1_000, 1_000, 1_000, 2_000]);
    for (const level of LEVELS.slice(2)) {
      expect(stakeAt(level)).toBeLessThanOrEqual(level.minimumCash);
    }
  });

  test('doesn’t count matchsticks', () => {
    const story = newStory(SAM);
    sitDown(story);
    expect(purseOf(story)).toBe(MATCHSTICKS);
    note(story, { type: 'bought-in', cash: MATCHSTICKS });
    getUp(story, { cash: dollars(150), heat: null, handsToGo: null, midShoe: false });
    expect(story).toMatchObject({ owes: 0, cash: OWN_CASH, matchsticks: dollars(150) });
    expect(wonAt(story)).toBe(dollars(-250));
    // Every try starts with a full box.
    sitDown(story);
    expect([purseOf(story), story.startedWith]).toEqual([MATCHSTICKS, MATCHSTICKS]);
  });
});

describe('starting a level over', () => {
  test('gives the minimum cash and clears the grades, but no loss is undone and nobody forgets', () => {
    const story = newStory(SAM, 7);
    story.broughtBack = ['true count'];
    sitDown(story);
    note(story, check(false));
    const heat = heatAt('at the table');
    startLevelOver(story, { cash: dollars(1_000), heat, handsToGo: 2, midShoe: false });
    expect(story).toMatchObject({
      level: 7,
      step: 'lesson',
      triesBefore: 1,
      broughtBack: ['true count'],
      heat,
      tables: 1,
    });
    sitDown(story);
    expect(story.card).toEqual(newReportCard());
    // They have $5,000 again, and owe the $4,000 that they lost.
    expect(story).toMatchObject({
      cash: dollars(5_000),
      owes: dollars(4_000),
      handsToGo: null,
    });
  });
});

test('every dollar comes from the beginning, the cards, a montage or Earl, whatever happens', () => {
  const random = seededRandom(1964);
  const some = (most: number) => Math.floor(random() * most);
  const wrong: string[] = [];
  const seen = { passed: 0, failed: 0, broke: 0, over: 0, moved: 0 };
  // Made only once, because the proof goes through all of this again for every break.
  const cards = new Map(
    LEVELS.map((level) => [level.level, [finished(level), finished(level, { plays: [50, 10] })]]),
  );
  for (let game = 0; game < 60; game++) {
    const story = newStory(SAM, 3);
    let [won, montages] = [0, 0];
    for (let step = 0; step < 60 && story.step !== 'the end for now'; step++) {
      const { cash, step: was } = story;
      const least = levelOf(story).minimumCash;
      if (was !== 'table') {
        goOn(story);
        if (was === 'report card' && story.step === 'montage') {
          montages += story.cash - cash;
          seen.passed += 1;
          if (story.cash < (story.level > 9 ? LAST_NIGHT : levelOf(story)).minimumCash) {
            wrong.push('a pass that is not enough for the next level');
          }
        } else if (was === 'report card') seen.failed += 1;
        else if (was === 'lesson' && story.cash < least) wrong.push('sat down with too little');
      } else {
        // The cards take anything from everything to nothing, or give some.
        let left = some(3) === 0 ? 0 : some(2 * cash);
        won += left - cash;
        if (left === 0) {
          const stake = stakeAt(levelOf(story));
          note(story, { type: 'bought-in', cash: stake });
          left += stake;
          seen.broke += 1;
        }
        const end = { cash: left, heat: null, handsToGo: null, midShoe: false };
        const how = some(4);
        if (how === 0) {
          startLevelOver(story, end);
          seen.over += 1;
        } else {
          if (how > 1) story.card = cards.get(story.level)![some(2)]!;
          else seen.moved += 1;
          getUp(story, end);
        }
      }
      if (story.cash !== OWN_CASH + won + montages + story.owes) wrong.push(`after ${was}`);
    }
  }
  expect(wrong).toEqual([]);
  expect(Math.min(...Object.values(seen))).toBeGreaterThan(50);
});

test('a game that begins in Reno has what everybody begins with, and borrows the rest to sit down', () => {
  const story = storyFromReno({ name: 'Sam', seed: 7 });
  const fromTheStart = newStory({ name: 'Sam', seed: 7 });
  expect(findLevel(FIRST_IN_RENO)).toMatchObject({ level: 6, place: 'reno' });
  // Everything else is as in any new game: nothing is known, tried or owed, and it's no trial.
  expect(story).toEqual({ ...fromTheStart, level: 6 });
  expect([story.cash, shortOf(story), story.owes]).toEqual([dollars(200), dollars(1_800), 0]);
  goOn(story);
  expect([story.step, story.cash, story.owes]).toEqual(['table', dollars(2_000), dollars(1_800)]);
  // It isn't what trying a level out begins with, where nothing's owed.
  expect(newStory({ name: 'You', seed: 7 }, 6).cash).toBe(dollars(2_000));
});
