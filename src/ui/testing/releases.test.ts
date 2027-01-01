import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { readVolumes } from '../../audio/volumes.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { BestTime } from '../../progress/best-time.ts';
import { FREE_PLAY_UPGRADES } from '../../progress/free-play.ts';
import { SaveSlot } from '../../progress/save.ts';
import { PlayerSettings } from '../../progress/settings.ts';
import { isWaiting } from '../../progress/story.ts';
import { Visit, type Free } from '../free-play/visit.ts';
import { StandIn } from '../game/stand-in.ts';
import { anything } from '../game/testing/sit-down.ts';
import { cashIn } from '../levels/playthrough.ts';
import { Memory, Player } from '../levels/testing/robot.ts';

const FOLDER = 'src/ui/testing/releases';
const GAME = 'the-long-count.game';

/** Somebody's whole browser, as a release that people have played left it. */
function browserOf(release: string, moment: string): Memory {
  const memory = new Memory();
  const all = JSON.parse(readFileSync(`${FOLDER}/${release}/${moment}.json`, 'utf8')) as Record<
    string,
    string
  >;
  for (const [key, text] of Object.entries(all)) memory.setItem(key, text);
  return memory;
}

const momentsOf = (release: string) =>
  readdirSync(`${FOLDER}/${release}`)
    .map((file) => file.replace(/\.json$/, ''))
    .toSorted();

/** Opens the Story there, the way the page does. */
function storyOf(memory: Memory): Player {
  const player = new Player({}, 1, 1);
  player.load(memory.getItem(GAME)!);
  return player;
}

/**
 * What the versions on joshua.win left in people's browsers. `node e2e/keep-the-release.ts` adds
 * the next one's, and nobody ever changes one that's there: these are games that would be lost.
 */
describe('whatever a released version left in a browser', () => {
  test('opens at the same moment, with the same money and grades', () => {
    const opened = (release: string) =>
      momentsOf(release).map((moment) => {
        const { story } = storyOf(browserOf(release, moment));
        const { level, step, triesBefore, broughtBack, owes, card } = story;
        const help = broughtBack.join(', ');
        return [moment, level, step, card.hands, cashIn(story), owes, triesBefore, help];
      });
    expect(readdirSync(FOLDER).toSorted()).toEqual(['first-release', 'reno']);
    expect(opened('reno')).toEqual([
      ['a-second-try-at-level-4', 4, 'table', 1, 49_500, 390_000, 1, 'running count'],
      ['a-second-try-at-level-8', 8, 'table', 1, 1_021_250, 0, 1, 'play advice'],
      ['a-wrong-count-at-level-5', 5, 'table', 20, 103_750, 0, 0, ''],
      ['asked-for-the-decks-at-level-7', 7, 'table', 29, 496_250, 0, 0, ''],
      ['in-a-hand-in-the-kitchen', 2, 'table', 16, 20_000, 0, 0, ''],
      ['in-a-lesson-about-gus', 7, 'lesson', 0, 500_000, 0, 0, ''],
      ['in-the-first-lesson', 1, 'lesson', 0, 20_000, 0, 0, ''],
      ['out-of-money-at-the-club', 3, 'table', 1, 0, 0, 0, ''],
      ['shown-out-of-reno', 9, 'montage', 40, 3_021_250, 0, 0, ''],
      ['waiting-for-the-next-town', 9, 'lesson', 40, 3_021_250, 0, 0, ''],
    ]);
    expect(opened('first-release')).toEqual([
      ['a-second-try-at-level-4', 4, 'table', 1, 49_500, 390_000, 1, 'running count'],
      ['a-wrong-count-at-level-5', 5, 'table', 20, 103_750, 0, 0, ''],
      ['in-a-hand-in-the-kitchen', 2, 'table', 16, 20_000, 0, 0, ''],
      ['in-the-first-lesson', 1, 'lesson', 0, 20_000, 0, 0, ''],
      ['out-of-money-at-the-club', 3, 'table', 1, 0, 0, 0, ''],
      ['waiting-for-the-next-town', 6, 'lesson', 42, 306_250, 0, 0, ''],
    ]);
  });

  test('can be played on to the end of the finished story', () => {
    for (const release of readdirSync(FOLDER)) {
      for (const moment of momentsOf(release)) {
        const player = storyOf(browserOf(release, moment));
        const { name } = player.story;
        if (!isWaiting(player.story)) player.playUntil(() => isWaiting(player.story));
        expect([moment, player.story.name, player.story.step]).toEqual([moment, name, 'lesson']);
      }
    }
  });

  test('goes on with the next level when it had come to the end, with every dollar', () => {
    const player = storyOf(browserOf('first-release', 'waiting-for-the-next-town'));
    const { cash } = player.story;
    expect(isWaiting(player.story, 5)).toBe(true);
    expect(isWaiting(player.story, 6)).toBe(false);
    player.playTo('table');
    expect(player.story).toMatchObject({ level: 6, step: 'table', cash, owes: 0 });
    player.playTo('montage');
    expect(player.story.level).toBe(7);
  });

  test('has the table of an evening in Free Play in it, with its results, and that can be played on', () => {
    for (const release of readdirSync(FOLDER)) {
      const memory = browserOf(release, 'waiting-for-the-next-town');
      const slot = new SaveSlot<Free>(memory, 'free-play', 'one', FREE_PLAY_UPGRADES);
      const found = slot.look();
      if (found.kind !== 'game') throw new Error(`Free Play is ${found.kind}`);
      const { choice, visit: numbers } = structuredClone(found.game);
      expect(choice).toMatchObject({ decks: 6, others: 3, rulesFrom: 'own', asks: 'every hand' });
      expect(choice.own.blackjackPays).toBe('6-to-5');
      expect(choice.aids['running count']).toBe('gone');
      expect(numbers.hands).toBeGreaterThanOrEqual(6);
      const visit = new Visit(slot, found.game, () => ({ heat: true, talk: true }));
      const stage = new StandIn();
      const sitting = visit.sitAt(stage);
      const random = seededRandom(5);
      for (let moves = 0; visit.free.visit.hands < numbers.hands + 20; moves++) {
        if (moves > 3_000) throw new Error('It never goes on');
        if (sitting.view.step === 'over') break;
        anything(sitting, random)?.();
        stage.playback.advance(60_000);
      }
      expect(visit.free.visit.hands).toBeGreaterThan(numbers.hands + 5);
    }
  });

  test('has everything set the way it was', () => {
    for (const [release, speedsUp] of [
      // What nobody could set yet is as it usually is.
      ['first-release', true],
      ['reno', false],
    ] as const) {
      const memory = browserOf(release, 'waiting-for-the-next-town');
      const set = { reduceMotion: true, heat: false, talk: false, pace: 'brisk' };
      expect([release, new PlayerSettings(memory).all]).toEqual([release, { ...set, speedsUp }]);
      expect(readVolumes(memory)).toEqual({ muted: true, table: 7, room: 7, music: 3 });
    }
  });

  test('has the best time for a deck in it, from the release on that had one', () => {
    const best = (release: string) =>
      new BestTime(browserOf(release, 'waiting-for-the-next-town')).best;
    expect([best('first-release'), best('reno')]).toEqual([null, 16]);
  });
});

/** Every merge goes out to the test version too, and somebody waits there since level 6. */
describe('a game that waited on the test version after level 6', () => {
  const waiting = () => {
    const memory = new Memory();
    const file = 'src/ui/testing/test-version/waiting-after-level-6.json';
    const all = JSON.parse(readFileSync(file, 'utf8')) as Record<string, string>;
    for (const [key, text] of Object.entries(all)) memory.setItem(key, text);
    return storyOf(memory);
  };

  test('goes on with level 7, with every dollar, and then to the end of Reno', () => {
    const player = waiting();
    const { cash } = player.story;
    expect(cash).toBe(815_000);
    expect(isWaiting(player.story, 6)).toBe(true);
    expect(isWaiting(player.story)).toBe(false);
    expect(player.story).toMatchObject({ level: 7, step: 'lesson', at: { part: 0 } });
    player.playTo('table');
    expect(player.story).toMatchObject({ level: 7, step: 'table', cash, owes: 0 });
    player.playTo('montage');
    expect(player.story.level).toBe(8);
    player.playUntil(() => isWaiting(player.story));
    expect(player.story).toMatchObject({ name: 'Sam', level: 9, step: 'lesson' });
  });
});
