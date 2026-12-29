import { describe, expect, test } from 'vitest';
import { betForCount, TRUE_COUNT_BETS } from '../../src/counting/bets.ts';
import { follow, newCount } from '../../src/counting/count.ts';
import { trueCount } from '../../src/counting/true-count.ts';
import { gradePlay } from '../../src/counting/grade.ts';
import { decksOf } from '../../src/engine/card.ts';
import { dollars } from '../../src/engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../src/engine/rules.ts';
import { seededRandom } from '../../src/engine/shuffle.ts';
import { ENDLESS, isBroke, PLAYER, SimulatedGame, shuffleTop, type Watch } from './game.ts';
import { gradeAll, resultsOf } from './grades.ts';
import { findLevel, SKILL_LINES } from '../../src/progress/levels.ts';
import { newReportCard, type ReportCard } from '../../src/progress/report-card.ts';
import { always, decksLeftFor, FLAT, PERFECT, taughtBy, waitFor, type Skill } from './player.ts';
import type { BetTable } from '../../src/counting/bets.ts';
import type { TableEvent } from '../../src/engine/events.ts';

const SEED = 1964;

describe('a simulated player', () => {
  test('knows the same count as the game does, even when the shoe runs out in mid-round', () => {
    // One deck dealt to the last card at a full table, so it often runs out.
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 1 };
    const setting = { rules, smallestBet: dollars(5), others: 4 };
    const game = new SimulatedGame(setting, PERFECT, ENDLESS, SEED);
    game.events = [];
    const count = newCount();
    let ranOut = 0;
    let checked = 0;
    let wrong = 0;
    const check = () => {
      for (const event of game.events!.splice(0)) {
        if (event.type === 'shuffled' && event.faceUp.length > 0) ranOut += 1;
        follow(count, event);
      }
      checked += 1;
      const cardsLeft = game.table.shoe.length - game.table.next;
      if (game.running !== count.running || game.thinks !== count.running) wrong += 1;
      if (cardsLeft !== count.cardsLeft) wrong += 1;
    };
    for (let round = 0; round < 3_000; round++) {
      game.playRound({ bet: check, insurance: check, play: check });
    }
    expect(wrong).toBe(0);
    expect(checked).toBeGreaterThan(5_000);
    expect(ranOut).toBeGreaterThan(300);
  });

  test('who does everything right is graded right every time, at every level', () => {
    for (const level of [3, 4, 5, 6, 7, 8, 9]) {
      const grades = report(level, {});
      const { runningCounts, trueCounts, decksLeft, bets, plays, insurance } = grades;
      const all = Object.values(grades);
      expect([level, ...all.map(({ asked, right }) => asked - right)]).toEqual([
        level,
        ...all.map(() => 0),
      ]);
      expect(Math.min(plays.asked, runningCounts.asked, insurance.asked)).toBeGreaterThan(60);
      expect(bets.asked).toBe(level < 5 ? 0 : 3_000);
      expect(trueCounts.asked > 0).toBe(level >= 6);
      expect(decksLeft.asked > 0).toBe(level >= 7);
    }
  });

  test('who lacks one skill loses marks for that one and no other', () => {
    const lost = (level: number, missing: Partial<Skill>) => {
      const lines = Object.entries(report(level, missing));
      return lines.flatMap(([name, { asked, right }]) => (right < asked ? [name] : []));
    };
    expect(lost(9, { bets: FLAT })).toEqual(['bets']);
    expect(lost(9, { plays: 'chart' })).toEqual(['plays', 'insurance']);
    // Everything that needs a true count.
    expect(lost(9, { divides: 'never' })).toEqual(['trueCounts', 'bets', 'plays', 'insurance']);
    expect(lost(9, { misses: 0.02 })).toEqual([
      'runningCounts',
      'trueCounts',
      'bets',
      'plays',
      'insurance',
    ]);
    // At level 5 it's the running count that's bet by, so not dividing costs nothing.
    expect(lost(5, { divides: 'never' })).toEqual([]);
  });

  test('misses as many cards as it was told to', () => {
    // Each card has the same chance of being missed, so on average that share of the count is gone.
    const kept = [0, 0.1, 0.5, 1].map((misses) => {
      const setting = { rules: LAS_VEGAS, smallestBet: dollars(5), others: 2 };
      const game = new SimulatedGame(setting, { ...PERFECT, misses }, ENDLESS, SEED);
      let thinks = 0;
      let running = 0;
      const bet: Watch['bet'] = () => {
        thinks += game.thinks * Math.sign(game.running);
        running += Math.abs(game.running);
      };
      for (let round = 0; round < 5_000; round++) game.playRound({ bet });
      return thinks / running;
    });
    expect(kept[0]).toBe(1);
    expect(kept[1]).toBeCloseTo(0.9, 1);
    expect(kept[2]).toBeCloseTo(0.5, 1);
    expect(kept[3]).toBe(0);
  });

  test('meets the same shoes as any other player with the same seed', () => {
    const shoes = (skill: Partial<Skill>, seed = SEED) => {
      const setting = { rules: RENO, smallestBet: dollars(5), others: 1 };
      const game = new SimulatedGame(setting, { ...PERFECT, ...skill }, ENDLESS, seed);
      const seen: string[] = [];
      while (seen.length < 20) {
        game.getReady();
        const before = game.shuffles;
        seen.push(game.table.shoe.map(({ rank, suit }) => rank + suit).join(' '));
        while (game.shuffles === before && game.table.waitingFor === 'bets') game.playRound();
      }
      return seen;
    };
    const perfect = shoes({});
    expect(new Set(perfect).size).toBe(20);
    expect(shoes({ plays: 'chart', bets: FLAT, misses: 0.1 })).toEqual(perfect);
    expect(shoes({}, SEED + 1)).not.toEqual(perfect);
  });
});

describe('count checks', () => {
  test('come before the shuffle, and a wrong answer is put right by the replay', () => {
    for (const number of [3, 4, 5, 9]) {
      const level = findLevel(number);
      const skill = { ...taughtBy(number), misses: 0.05 };
      const game = new SimulatedGame(level, skill, ENDLESS, SEED);
      const { watch, card } = gradeAll(level, seededRandom(SEED));
      const { runningCounts, trueCounts, decksLeft } = card;
      const asked = () => runningCounts.asked + trueCounts.asked + decksLeft.asked;
      // A right true count can come from a wrong running count, and then nothing puts it right.
      const wrong = () =>
        [runningCounts, trueCounts].reduce((sum, t) => sum + t.asked - t.right, 0);
      const seen = { shuffles: 0, askedThen: 0, notZero: 0, wrong: 0, wrongAfter: 0 };
      const roundOver: Watch['roundOver'] = () => {
        const before = asked();
        const wrongBefore = wrong();
        const running = game.running;
        watch.roundOver!(game);
        if (wrong() > wrongBefore) {
          seen.wrong += 1;
          if (game.thinks !== running) seen.wrongAfter += 1;
        }
        if (game.table.waitingFor !== 'shuffle') return;
        seen.shuffles += 1;
        seen.askedThen += asked() - before;
        if (running !== 0) seen.notZero += 1;
      };
      for (let round = 0; round < 1_000; round++) game.playRound({ ...watch, roundOver });
      expect(seen.wrongAfter).toBe(0);
      expect(seen.wrong).toBeGreaterThan(20);
      expect(seen.notZero).toBeGreaterThan(seen.shuffles / 2);
      // At level 3 they come after every hand anyway.
      expect(seen.askedThen).toBe(seen.shuffles);
      // One in five at level 9 is an average, so it gets some room.
      const others = 1_000 / level.checks!.every;
      expect(asked()).toBeGreaterThanOrEqual(others * 0.9);
      expect(asked()).toBeLessThanOrEqual(others * 1.1 + seen.shuffles);
    }
  });
});

test('decks left are judged by the marks a player goes by, and never less than the lowest', () => {
  const judged = (divides: Skill['divides']) =>
    [104, 77, 60, 20].map((inShoe) => decksLeftFor({ divides }, inShoe));
  expect(judged('by half decks')).toEqual([2, 1.5, 1, 0.5]);
  expect(judged('by whole decks')).toEqual([2, 1, 1, 1]);
  // Someone who doesn't know what they're for can still judge them.
  expect(judged('never')).toEqual([2, 1.5, 1, 0.5]);
  expect(judged('by one deck')).toEqual([1, 1, 1, 1]);
});

describe('what a level has taught', () => {
  test('is betting by the count from level 5, and playing by it from level 8', () => {
    const bets = [3, 4, 5, 6, 7, 8, 9].map((level) => {
      const { bets, plays } = taughtBy(level);
      return [bets.by, bets.steps.map((step) => step.bets).join(' '), plays];
    });
    expect(bets).toEqual([
      ['true', '1', 'chart'],
      ['true', '1', 'chart'],
      ['running', '1 2 3 4', 'chart'],
      ['true', '1 2 4 8', 'chart'],
      ['true', '1 2 4 8', 'chart'],
      ['true', '1 2 4 8', 'chart and count'],
      ['true', '1 2 4 8', 'chart and count'],
    ]);
  });

  test('ways of betting that the game never teaches do what they are called', () => {
    const at = (bets: BetTable) => [-20, 1, 2, 3, 30].map((count) => betForCount(bets, count, 100));
    expect([FLAT, always(8), waitFor(3, 20)].map(at)).toEqual([
      [100, 100, 100, 100, 100],
      [800, 800, 800, 800, 800],
      [100, 100, 100, 2_000, 2_000],
    ]);
  });

  test('a player who cannot make the smallest bet is broke, and one who just can is not', () => {
    const smallestBet = dollars(5);
    const cash = [0, dollars(4.5), dollars(5) - 1, dollars(5), dollars(5) + 50];
    expect(cash.map((one) => isBroke(one, { smallestBet }))).toEqual([
      true,
      true,
      true,
      false,
      false,
    ]);
  });
});

describe('a true count check', () => {
  test('lets one off through until level 7, and nothing off from level 8', () => {
    const shareLetThrough = (number: number, off: number) => {
      const level = findLevel(number);
      const { watch, card } = gradeAll(level, seededRandom(SEED));
      const game = new SimulatedGame(level, taughtBy(number), ENDLESS, SEED);
      const roundOver: Watch['roundOver'] = ({ table, running }) => {
        const inShoe = table.shoe.length - table.next;
        // Someone with the right running count whose true count is off by this much.
        const answer = trueCount(running, inShoe) + off;
        const thinks = { thinks: running, thinksTrue: answer, thinksDecks: 1 };
        watch.roundOver!({ table, running, ...thinks } as SimulatedGame);
      };
      for (let round = 0; round < 3_000; round++) game.playRound({ roundOver });
      expect(card.trueCounts.asked).toBeGreaterThan(20);
      return card.trueCounts.right / card.trueCounts.asked;
    };
    expect([6, 7, 8, 9].map((level) => shareLetThrough(level, 0))).toEqual([1, 1, 1, 1]);
    expect([6, 7].map((level) => shareLetThrough(level, -1))).toEqual([1, 1]);
    // It's still right where another reading of the discard tray is fair, but that's rare.
    expect(Math.max(...[8, 9].map((level) => shareLetThrough(level, -1)))).toBeLessThan(0.3);
  });
});

describe('many report cards', () => {
  test('are each judged by themselves, and not by the average of them all', () => {
    const level = findLevel(8);
    const card = (right: number): ReportCard => {
      const [all, once] = [
        { right: 100, asked: 100 },
        { right: 1, asked: 1 },
      ];
      const skills = Object.fromEntries(
        SKILL_LINES.map((line) => [line, once]),
      ) as ReportCard['skills'];
      const runningCounts = { right, asked: 100 };
      return { ...newReportCard(), runningCounts, bets: all, plays: all, skills };
    };
    // 95% on average, which is level 8's line, but only two of them are on or over it.
    const three = [card(100), card(100), card(85)];
    expect(resultsOf(level, three)).toEqual({
      shares: { counts: 0.95, bets: 1, plays: 1 },
      passed: 2,
      passedOnGrades: 2,
    });
    // Without the level's own skill the grades alone would still do.
    const without = { ...card(100), skills: newReportCard().skills };
    expect(resultsOf(level, [without])).toMatchObject({ passed: 0, passedOnGrades: 1 });
  });
});

describe('the other players', () => {
  test('play the chart for the smallest bet, and never insure', () => {
    const setting = { rules: LAS_VEGAS, smallestBet: dollars(5), others: 4 };
    const game = new SimulatedGame(setting, PERFECT, ENDLESS, SEED);
    const events: TableEvent[] = [];
    game.events = events;
    const plays: boolean[] = [];
    const otherPlay: Watch['otherPlay'] = ({ table }, play) => {
      plays.push(gradePlay(table, play, null).right && table.turn!.seat !== PLAYER);
    };
    for (let round = 0; round < 500; round++) game.playRound({ otherPlay });
    const theirs = events.filter((event) => 'seat' in event && event.seat !== PLAYER);
    const bets = theirs.flatMap((event) => (event.type === 'bet-placed' ? [event.bet] : []));
    const insured = theirs.flatMap((event) =>
      event.type === 'insurance-answered' ? [event.insurance] : [],
    );
    expect(bets).toEqual(Array(4 * 500).fill(dollars(5)));
    expect(new Set(insured)).toEqual(new Set([0]));
    expect(plays.length).toBeGreaterThan(2_000);
    expect(plays).not.toContain(false);
    // The player beside them raises, so they aren't just copying.
    const ours = events.flatMap((event) =>
      event.type === 'bet-placed' && event.seat === PLAYER ? [event.bet] : [],
    );
    expect(new Set(ours).size).toBe(TRUE_COUNT_BETS.steps.length);
  });
});

describe('a deck with one card gone', () => {
  test('never deals that one, and leaves the others to chance', () => {
    const setting = { rules: HOT_SPRINGS, smallestBet: dollars(1), others: 0, freshShuffle: true };
    const game = new SimulatedGame({ ...setting, without: '5' }, PERFECT, ENDLESS, SEED);
    const next = new Map<string, number>();
    const DEALS = 5_100;
    for (let deal = 0; deal < DEALS; deal++) {
      game.getReady();
      const [burned, first] = game.table.shoe;
      expect(burned!.rank).toBe('5');
      next.set(first!.rank, (next.get(first!.rank) ?? 0) + 1);
      game.playRound();
    }
    // Three fives are left among 51 cards, and four of each other kind.
    expect(next.size).toBe(13);
    for (const [rank, times] of next) {
      const fair = (DEALS * (rank === '5' ? 3 : 4)) / 51;
      expect(Math.abs(times - fair), rank).toBeLessThan(4 * Math.sqrt(fair));
    }
    const whole = new SimulatedGame(setting, PERFECT, ENDLESS, SEED);
    const burned = new Set(
      Array.from({ length: 200 }, () => {
        whole.getReady();
        return whole.table.shoe[0]!.rank;
      }),
    );
    expect(burned.size).toBe(13);
  });
});

describe('a quick shuffle', () => {
  test('gives every card the same chance of every place that can be dealt', () => {
    // Two decks, so that there are cards below the ones that are shuffled into place.
    const cards = decksOf(2).map((card) => ({ ...card }));
    const numbered = new Map(cards.map((card, index) => [card, index]));
    const random = seededRandom(SEED);
    const shuffles = 30_000;
    const times = Array.from({ length: 3 }, () => Array<number>(104).fill(0));
    for (let one = 0; one < shuffles; one++) {
      shuffleTop(cards, random);
      [0, 25, 51].forEach((place, row) => {
        times[row]![numbered.get(cards[place]!)!]! += 1;
      });
    }
    const usual = shuffles / 104;
    // Five standard deviations either way.
    const off = times.flat().map((count) => Math.abs(count - usual) / Math.sqrt(usual));
    expect(Math.max(...off)).toBeLessThan(5);
  });
});

/** The game's own grades for many hands at one level. */
function report(number: number, change: Partial<Skill>) {
  const level = findLevel(number);
  const { watch, card } = gradeAll(level, seededRandom(SEED));
  const game = new SimulatedGame(level, { ...taughtBy(number), ...change }, ENDLESS, SEED);
  for (let round = 0; round < 3_000; round++) game.playRound(watch);
  const { runningCounts, trueCounts, decksLeft, bets, plays, insurance } = card;
  return { runningCounts, trueCounts, decksLeft, bets, plays, insurance };
}
