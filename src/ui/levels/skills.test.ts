import { describe, expect, test } from 'vitest';
import { findLevel, LEVELS } from '../../progress/levels.ts';
import { failedOn, isPassed } from '../../progress/report-card.ts';
import { levelOf } from '../../progress/story.ts';
import { Player, type Robot } from './testing/robot.ts';

/**
 * Whole levels, played by somebody who has or hasn't got the skill, through the same code as the
 * page. The simulator tries many more of them, but it has no pit boss to walk away from, no aids to
 * ask for, and no page to close.
 */

/** Dozens of levels each, card by card, and the pipeline's computers are slow. */
const PATIENCE = { timeout: 180_000 };

/** Plays one level to its report card. */
function play(robot: Robot, level: number, seed: number): Player {
  const player = new Player(robot, level, seed);
  player.playTo('report card');
  return player;
}

const passed = ({ story }: Player) => isPassed(story.card, levelOf(story));

describe('somebody who gets everything right', () => {
  test(
    'passes every level, whatever they do about the pit boss and however often they leave',
    PATIENCE,
    () => {
      const failed = LEVELS.flatMap(({ level }) =>
        [1, 3].flatMap((seed) => {
          const robot = { pulls: { often: 0.1 * seed }, leaves: 0.05 };
          const player = play(robot, level, 100 * level + seed);
          return passed(player)
            ? []
            : [[level, seed, failedOn(player.story.card, findLevel(level))]];
        }),
      );
      expect(failed).toEqual([]);
    },
  );
});

test(
  'nobody who plays right is stuck, even after making every pit boss suspicious',
  PATIENCE,
  () => {
    const hands = [21, 22, 23, 24, 25].map((seed) => {
      const player = play({ leavesEarly: 7 }, 7, seed);
      expect([seed, failedOn(player.story.card, findLevel(7))]).toEqual([seed, []]);
      return player.story.card.hands;
    });
    // As long as anybody else's.
    expect(Math.max(...hands)).toBeLessThan(120);
  },
);

test('nobody is kept at level 7 or 8 for long, whoever they are', PATIENCE, () => {
  const handsIn = (robot: Robot, tries: readonly (readonly [level: number, seed: number])[]) =>
    tries.map(([level, seed]) => play(robot, level, seed).story.card.dealt);
  // Left to chance, a true count or the decks left didn't come up for 122, 102 and 73 hands here. If
  // one of these levels asks more or less often one day, look for three such games again.
  const right = handsIn({}, [
    [8, 1_210],
    [8, 5_443],
    [7, 6_432],
  ]);
  expect(Math.max(...right)).toBeLessThan(50);
  expect(Math.min(...right)).toBeGreaterThanOrEqual(40);
  // And the first of these went on for 459, because the pit boss never let them see the end of a
  // shoe. Whoever is thrown out loses the shoe they're in, so for them it's still a few more.
  const jumps = handsIn({ jumps: true }, [
    [7, 7_142],
    [7, 3],
    [8, 7_142],
  ]);
  expect(Math.max(...jumps)).toBeLessThan(80);
});

test('a level asks more often only for what hasn’t come up, and not once it has', PATIENCE, () => {
  const asked = (level: number, which: 'trueCounts' | 'decksLeft') =>
    [1, 2, 3, 4, 5, 6].reduce((sum, seed) => {
      return sum + play({}, level, 10 * level + seed).story.card[which].asked;
    }, 0);
  // In six tries. Asked for all along, it would be 121, 49 and 150.
  expect(asked(7, 'decksLeft')).toBeLessThan(95);
  expect(asked(8, 'trueCounts')).toBeLessThan(35);
  expect(asked(9, 'trueCounts')).toBeLessThan(40);
});

test('one wrong count doesn’t cost anybody level 8, and two do', PATIENCE, () => {
  const tries = (slips: number) =>
    Array.from({ length: 12 }, (_, seed) => {
      const { story } = play({ slips }, 8, 801 + seed);
      const wrong = story.card.wrong.filter(({ note }) => note.type === 'count-check');
      return [wrong.length, story.card.hands < 60, failedOn(story.card, findLevel(8)).join()];
    });
  expect(tries(1)).toEqual(Array(12).fill([1, true, '']));
  expect(tries(2)).toEqual(Array(12).fill([2, true, 'counts']));
});

describe('somebody who’s missing the level’s skill', () => {
  test('never passes, whatever they do about the pit boss', PATIENCE, () => {
    const walks = { pulls: { often: 0.2 } };
    const missing: [string, Robot, number[], seeds?: number[]][] = [
      ['never raises', { neverRaises: true, ...walks }, [5, 6, 7, 8, 9]],
      ['never divides', { neverDivides: true, ...walks }, [6, 7, 8, 9]],
      ['takes every shoe for one deck', { decks: 1, ...walks }, [7]],
      ['takes every shoe for one and a half', { decks: 1.5, ...walks }, [7]],
      ['plays the chart alone', { chartAlone: true, ...walks }, [8, 9]],
      // With these seeds it would pass for the skill, if there weren't a line for the other plays.
      ['always stands on 16 against a 10', { standsOn16: true, ...walks }, [8, 9], [4, 2]],
      ['doesn’t count at all', { always: 0, ...walks }, [2, 4, 7]],
    ];
    const through = missing.flatMap(([name, robot, levels, seeds]) =>
      levels
        .filter((level, place) => passed(play(robot, level, seeds?.[place] ?? 7 * level)))
        .map((level) => [name, level]),
    );
    expect(through).toEqual([]);
  });

  test(
    'doesn’t pass with help either, on any try, once the help isn’t always there',
    PATIENCE,
    () => {
      // They use every aid there is, and fail until it has come back.
      const missing: [Robot, number[]][] = [
        [{ neverRaises: true, asks: true }, [7, 8, 9]],
        [{ neverDivides: true, asks: true }, [7, 8, 9]],
        [{ chartAlone: true, asks: true }, [8, 9]],
      ];
      for (const [robot, levels] of missing) {
        for (const level of levels) {
          const player = new Player(robot, level, 3 * level);
          for (let one = 0; one < 3; one++) player.playTo('report card');
          player.playTo('lesson');
          expect([level, player.story.level, player.story.triesBefore]).toEqual([level, level, 3]);
          expect(player.story.broughtBack.length).toBeGreaterThan(0);
        }
      }
    },
  );

  test('can’t get by with counting a few cards at one table after another', PATIENCE, () => {
    // Anybody can count 25 cards. After that these lose the count one time in three.
    const loses = { losesCount: 0.35, afterCards: 25 };
    const ways: [string, Robot][] = [
      ['stays', loses],
      ['sits out a hand at every table', { ...loses, hops: { from: 40, times: 25, hands: 0 } }],
      ['plays a hand at every table', { ...loses, hops: { from: 40, times: 25, hands: 1 } }],
      ['sits out whenever they may', { ...loses, pulls: { often: 1, levers: ['sit out'] } }],
      ['does it from the start', { ...loses, hops: { from: 0, times: 30, hands: 1 } }],
    ];
    // Without the two rules about it, nearly all of these passed.
    const tries = [
      [7, 2],
      [8, 19],
      [9, 6],
      [9, 10],
      [9, 36],
    ] as const;
    const through = ways.flatMap(([name, robot]) =>
      tries.flatMap(([level, seed]) => (passed(play(robot, level, seed)) ? [[name, level]] : [])),
    );
    expect(through).toEqual([]);
    // Somebody who counts all of them loses nothing by it but time.
    const right = play({ hops: { from: 0, times: 30, hands: 1 } }, 9, 4);
    expect(passed(right)).toBe(true);
    const { dealt, hands } = right.story.card;
    expect(dealt - hands).toBeGreaterThanOrEqual(30);
  });

  test('can’t collect right counts from table to table while the count is there', PATIENCE, () => {
    const collects: Robot = {
      losesCount: 0.5,
      pulls: { often: 0.99, levers: ['sit out', 'walk away'], whileHelped: true },
    };
    const player = new Player(collects, 8, 8);
    player.playTo('report card');
    // Without a wrong count the first time there'd be nothing on the table to collect.
    player.playTo('lesson');
    expect(player.story.broughtBack).toContain('running count');
    player.playTo('report card');
    expect(failedOn(player.story.card, findLevel(8))).toEqual(['counts']);
  });
});
