import { describe, expect, test } from 'vitest';
import { dollars } from '../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../engine/rules.ts';
import type { Aid } from './aids.ts';
import {
  ASKS,
  beginVisit,
  checksFor,
  clearNumbers,
  DECKS,
  judgedBy,
  nextTable,
  noNumbers,
  noteInFreePlay,
  placeOf,
  rulesOf,
  TOWN_RULES,
  USUAL_TABLE,
  withRulesFrom,
  writeWon,
  type FreePlay,
  type OwnRules,
  type TableChoice,
} from './free-play.ts';
import { findLevel } from './levels.ts';
import { bet, check, EASY, heatAt, insurance, play, SIXTEEN } from './testing/notes.ts';

const OWN: OwnRules = {
  dealerHitsSoft17: true,
  doubleOn: '10-or-11',
  doubleAfterSplit: true,
  blackjackPays: '6-to-5',
};
const table = (change: Partial<TableChoice> = {}): TableChoice => ({ ...USUAL_TABLE, ...change });
const visit = (change: Partial<TableChoice> = {}) => beginVisit(table(change), 7);

describe('the rules of a table', () => {
  test('are a town’s own, with any number of decks and the shuffle that goes with that', () => {
    const rules = { 'hot springs': HOT_SPRINGS, reno: RENO, 'las vegas': LAS_VEGAS } as const;
    expect(TOWN_RULES).toEqual(rules);
    const dealt = { 1: 0.55, 2: 0.65, 4: 0.75, 6: 0.75 };
    for (const town of ['hot springs', 'reno', 'las vegas'] as const) {
      for (const decks of DECKS) {
        // What the player once chose for a table of their own has nothing to do with it.
        const made = rulesOf(table({ rulesFrom: town, decks, own: OWN }));
        expect(made).toEqual({ ...rules[town], decks, dealtBeforeShuffle: dealt[decks] });
      }
    }
  });

  test('are the player’s own when that’s what they want', () => {
    expect(rulesOf(table({ rulesFrom: 'own', own: OWN, decks: 6 }))).toEqual({
      ...OWN,
      decks: 6,
      dealtBeforeShuffle: 0.75,
    });
  });

  test('of another town bring its decks along, and the player’s own begin with what was there', () => {
    const usual = table({ others: 3 });
    const reno = withRulesFrom(usual, 'reno');
    expect(reno).toEqual({ ...usual, rulesFrom: 'reno', decks: 2 });
    const own = withRulesFrom({ ...reno, decks: 6 }, 'own');
    expect([own.rulesFrom, own.decks]).toEqual(['own', 6]);
    expect(own.own).toEqual({
      dealerHitsSoft17: true,
      doubleOn: '10-or-11',
      doubleAfterSplit: false,
      blackjackPays: '3-to-2',
    });
    expect(rulesOf(own)).toEqual(rulesOf({ ...reno, decks: 6 }));
  });

  test('say where it is: in that town, or by how many decks there are', () => {
    const towns = (['hot springs', 'reno', 'las vegas'] as const).map((rulesFrom) =>
      placeOf(table({ rulesFrom, decks: 1 })),
    );
    expect(towns).toEqual(['club', 'reno', 'stripCasino']);
    const own = DECKS.map((decks) => placeOf(table({ rulesFrom: 'own', decks })));
    expect(own).toEqual(['club', 'reno', 'stripCasino', 'stripCasino']);
  });
});

test('the table that’s there for whoever doesn’t choose one', () => {
  expect(rulesOf(USUAL_TABLE)).toEqual(LAS_VEGAS);
  expect(USUAL_TABLE).toMatchObject({ others: 2, smallestBet: dollars(25), asks: 'never' });
  // What to look at is there, and what to do only when somebody asks.
  expect(USUAL_TABLE.aids).toEqual({
    'card values': 'always',
    'running count': 'always',
    'true count': 'on request',
    'bet advice': 'on request',
    'play advice': 'on request',
  });
});

describe('what answers are judged by', () => {
  test('is as strict as in the Story once everything has been taught', () => {
    const { judging, playsBy } = judgedBy(USUAL_TABLE);
    expect(judging).toEqual(findLevel(9).judging);
    expect(playsBy).toBe('chart and count');
  });

  test('is the running count with one deck and the true count with more, and later at 6 to 5', () => {
    const goodFrom = (own: OwnRules) =>
      DECKS.map((decks) => {
        const { by, steps } = judgedBy(table({ rulesFrom: 'own', own, decks })).betTable;
        return `${by} ${steps[1]!.from}`;
      });
    expect(goodFrom({ ...OWN, blackjackPays: '3-to-2' })).toEqual([
      'running 1',
      'true 2',
      'true 2',
      'true 2',
    ]);
    expect(goodFrom(OWN)).toEqual(['running 3', 'true 5', 'true 5', 'true 5']);
  });
});

describe('how often the count is asked for', () => {
  test('is as often as the player likes, and by surprise once in four hands', () => {
    const often = ASKS.map((asks) => {
      const checks = checksFor(asks, 4);
      return checks && [checks.every, checks.atRandom, checks.beforeShuffle];
    });
    expect(often).toEqual([null, [1, false, true], [2, false, true], [4, true, true]]);
  });

  test('is for everything there is to know, but only the running count with one deck', () => {
    const { trueCount, decksLeft } = findLevel(9).checks!;
    for (const decks of [2, 4, 6] as const) {
      expect(checksFor('every hand', decks)).toMatchObject({ trueCount, decksLeft });
    }
    expect(checksFor('every hand', 1)).toMatchObject({
      trueCount: null,
      decksLeft: null,
      every: 1,
    });
    expect(checksFor('never', 1)).toBeNull();
  });
});

describe('the money', () => {
  test('is a hundred smallest bets to begin with, at a new table with nothing on it yet', () => {
    const begun = [5, 100].map((smallest) => visit({ smallestBet: dollars(smallest) }));
    expect(begun.map(({ cash }) => cash)).toEqual([500, 10_000].map(dollars));
    expect(begun[0]).toMatchObject({ seed: 7, tables: 0, seat: null, heat: null, wonHere: 0 });
  });

  test('that’s won or lost is added up from table to table, and never counted twice', () => {
    const free = visit();
    const altogether = { ...noNumbers(), won: dollars(1_000) };
    free.altogether = altogether;
    writeWon(free, dollars(50));
    writeWon(free, dollars(50));
    writeWon(free, dollars(-20));
    expect([free.visit.won, free.altogether.won]).toEqual([-20, 980].map(dollars));
    const heat = heatAt('closer');
    nextTable(free, { cash: dollars(2_480), heat });
    expect(free).toMatchObject({ cash: dollars(2_480), heat, seat: null, tables: 1 });
    // The next table begins at nothing, and what came before stays.
    writeWon(free, dollars(30));
    expect([free.visit.won, free.altogether.won]).toEqual([10, 1_010].map(dollars));
  });

  test('of the next visit is new, and the numbers from before it stay', () => {
    const before = visit();
    writeWon(before, dollars(75));
    const next = beginVisit(table({ decks: 2 }), 8, before.altogether);
    expect([next.visit.won, next.altogether.won, next.wonHere]).toEqual([0, dollars(75), 0]);
    expect(next.choice.decks).toBe(2);
  });
});

describe('the numbers', () => {
  const level = findLevel(8);
  /** What's counted after these, with this on the table since the last hand. */
  const after = (seen: readonly Aid[], ...notes: Parameters<typeof noteInFreePlay>[1][]) => {
    const free = visit();
    for (const note of notes) noteInFreePlay(free, note, seen);
    expect(free.altogether).toEqual(free.visit);
    return free.visit;
  };
  const alone = (right: number, asked: number) => ({
    alone: { right, asked },
    helped: { right: 0, asked: 0 },
  });
  const helped = (right: number, asked: number) => ({
    alone: { right: 0, asked: 0 },
    helped: { right, asked },
  });

  test('count every hand, and every answer as the Story judges it', () => {
    const numbers = after(
      [],
      bet(level, 1, 0),
      bet(level, 8, 0),
      play(level, 'stand', EASY),
      play(level, 'hit', EASY),
      play(level, 'stand', SIXTEEN, 2),
      insurance(level, false, 0),
      insurance(level, true, 0),
      check(true),
      check(false, 'true count'),
      check(true, 'decks left'),
    );
    expect(numbers).toEqual({
      hands: 2,
      won: 0,
      bets: alone(1, 2),
      plays: alone(3, 5),
      counts: alone(2, 3),
    });
  });

  test('leave out a bet when there was nothing to choose, and whatever isn’t an answer', () => {
    const few = bet(level, 1, 0, { cash: dollars(30) });
    const asked = { type: 'aid-asked-for', aid: 'play advice' } as const;
    const numbers = after([], few, asked, { type: 'bought-in', cash: dollars(2_500) });
    expect(numbers).toEqual({ ...noNumbers(), hands: 1 });
  });

  test('count a right answer after a hand that was sat out as well', () => {
    const extra = check(true, 'running count', 'no', { extra: true });
    expect(after([], extra).counts).toEqual(alone(1, 1));
  });

  test('keep what had help apart, whichever help it was', () => {
    const answers = {
      'running count': check(true),
      'true count': check(true, 'true count'),
      'decks left': check(true, 'decks left'),
      bet: bet(level, 1, 0),
      insurance: insurance(level, false),
      play: play(level, 'stand', EASY),
      'count-based play': play(level, 'stand', SIXTEEN, 2),
    };
    const kinds = {
      'running count': 'counts',
      'true count': 'counts',
      'decks left': 'counts',
      bet: 'bets',
      insurance: 'plays',
      play: 'plays',
      'count-based play': 'plays',
    } as const;
    /** The answers that an aid by itself makes easier. */
    const easier = (aid: Aid) =>
      (Object.keys(answers) as (keyof typeof answers)[]).filter((name) => {
        const numbers = after([aid], answers[name])[kinds[name]];
        const isHelped = numbers.helped.asked === 1;
        expect(numbers).toEqual(isHelped ? helped(1, 1) : alone(1, 1));
        return isHelped;
      });
    const byTheCount = ['bet', 'insurance', 'count-based play'];
    expect(easier('card values')).toEqual(['running count', 'true count']);
    expect(easier('running count')).toEqual(['running count', 'true count', ...byTheCount]);
    expect(easier('true count')).toEqual([
      'running count',
      'true count',
      'decks left',
      ...byTheCount,
    ]);
    expect(easier('bet advice')).toEqual(['bet']);
    expect(easier('play advice')).toEqual(['insurance', 'play', 'count-based play']);
  });

  test('can be cleared, and nothing else goes with them', () => {
    const free: FreePlay = visit();
    noteInFreePlay(free, bet(level, 1, 0), []);
    writeWon(free, dollars(25));
    const { choice, cash } = free;
    clearNumbers(free, false);
    expect([free.visit, free.altogether]).toEqual([noNumbers(), noNumbers()]);
    expect([free.choice, free.cash, free.wonHere]).toEqual([choice, cash, dollars(25)]);
    // What's won from here on is all that's counted.
    writeWon(free, dollars(40));
    expect(free.visit.won).toBe(dollars(15));
    // A hand that's going on will bring its money, so it has to be one of the hands.
    clearNumbers(free, true);
    expect([free.visit, free.altogether]).toEqual(Array(2).fill({ ...noNumbers(), hands: 1 }));
  });
});
