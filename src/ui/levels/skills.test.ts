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

describe('somebody who’s missing the level’s skill', () => {
  test('never passes, whatever they do about the pit boss', PATIENCE, () => {
    const walks = { pulls: { often: 0.2 } };
    const missing: [string, Robot, number[]][] = [
      ['never raises', { neverRaises: true, ...walks }, [5, 6, 7, 8, 9]],
      ['never divides', { neverDivides: true, ...walks }, [6, 7, 8, 9]],
      ['takes every shoe for one deck', { decks: 1, ...walks }, [7]],
      ['takes every shoe for one and a half', { decks: 1.5, ...walks }, [7]],
      ['plays the chart alone', { chartAlone: true, ...walks }, [8, 9]],
      ['always stands on 16 against a 10', { standsOn16: true, ...walks }, [8, 9]],
      ['doesn’t count at all', { always: 0, ...walks }, [2, 4, 7]],
    ];
    const through = missing.flatMap(([name, robot, levels]) =>
      levels.filter((level) => passed(play(robot, level, 7 * level))).map((level) => [name, level]),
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
