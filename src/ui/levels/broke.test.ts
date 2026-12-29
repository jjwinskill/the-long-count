import { describe, expect, test } from 'vitest';
import { LAST_NIGHT, LEVELS, MONEY_LEVELS } from '../../progress/levels.ts';
import { stakeAt } from '../../progress/story.ts';
import { withLoan } from '../../story/loans.ts';
import { next, resume, start, type Bookmark } from '../../story/reader.ts';
import { SCENES } from '../../story/scenes.ts';
import { amountText } from '../../table/words.ts';
import { BROKE, brokeScene } from './broke.ts';
import { Player } from './testing/robot.ts';

const LOAN = { stake: '$1,000', owed: '$3,456' };
const played = Object.values(BROKE).flatMap((scenes) => scenes ?? []);
const lines = (scene: string) => {
  const { panels } = withLoan(SCENES.get(scene)!, LOAN);
  return panels.flatMap(({ steps }) =>
    steps.flatMap((step) => ('replies' in step ? step.replies.flatMap(({ then }) => then) : step)),
  );
};
/** How many presses it takes to get to the end, answering whatever is asked first. */
const presses = (id: string) =>
  SCENES.get(id)!.panels.reduce(
    (sum, { steps }) =>
      sum +
      steps.reduce(
        (more, step) => more + ('replies' in step ? 1 + step.replies[0]!.then.length : 1),
        0,
      ),
    0,
  );

describe('a word with Earl', () => {
  test('is there at every level that’s played for money, in every town, and not in the kitchen', () => {
    const at = [...LEVELS, LAST_NIGHT].map(({ level, place }) => {
      const scene = brokeScene(place, 0);
      return [level, scene && SCENES.get(scene)!.panels[0]!.place];
    });
    expect(at).toEqual([
      [1, null],
      [2, null],
      ...[3, 4, 5].map((level) => [level, 'club']),
      ...[6, 7, 8].map((level) => [level, 'reno']),
      // No door in Las Vegas is open to him, so it's out on the street.
      [9, 'strip'],
      [10, 'strip'],
    ]);
  });

  test('gets shorter after the first time, and isn’t the same one twice in a row', () => {
    for (const { place } of MONEY_LEVELS) {
      const times = Array.from({ length: 7 }, (_, before) => brokeScene(place, before)!);
      expect(presses(times[0]!)).toBeGreaterThan(3);
      expect(presses(times[0]!)).toBeLessThan(8);
      expect(times.slice(1).map(presses)).toEqual([2, 1, 2, 1, 2, 1]);
      times.slice(1).forEach((scene, at) => expect(scene).not.toBe(times[at]));
    }
  });

  test('always says what he lends and what that comes to, and that the count still holds', () => {
    expect(new Set(played).size).toBe(9);
    for (const id of played) {
      const said = lines(id)
        .map(({ say }) => say)
        .join(' ');
      expect(said, id).toContain(LOAN.stake);
      expect(said, id).toContain(LOAN.owed);
      expect(said, id).not.toMatch(/[{}]/);
      expect(said, id).toMatch(/count/);
      // Nobody can know how a hand came out, or whether anything the player did was wrong.
      expect(said, id).not.toMatch(/mistake|you should|you shouldn’t|grade/i);
    }
  });

  test('is picked up at the same line after closing the page', () => {
    for (const id of played) {
      const scene = withLoan(SCENES.get(id)!, LOAN);
      for (let at: Bookmark | null = start(scene); at;) {
        const kept = JSON.parse(JSON.stringify(at)) as unknown;
        expect(resume(scene, kept)).toEqual(at);
        const following = next(scene, at);
        // A question stays there until it's answered.
        if (following && JSON.stringify(following) === JSON.stringify(at)) break;
        at = following;
      }
    }
  });
});

describe('going broke in the middle of a level', () => {
  /** Somebody who bets everything, at the moment their last chip is gone. */
  const broke = (level: number, seed = 41) => {
    const player = new Player({ allIn: true }, level, seed);
    player.playToTable('broke');
    return player;
  };
  const table = ({ story }: Player) => {
    const { sitting, drawn } = story.seat!;
    const { shoe, next: at } = sitting.table;
    return { shoe: shoe.slice(at), count: sitting.count, checks: sitting.checks, drawn };
  };

  test('leads back to the same table, the same shoe and the same count, at every level', () => {
    for (const { level } of MONEY_LEVELS) {
      const player = broke(level);
      const [before, card] = [table(player), structuredClone(player.story.card)];
      const { owes, cash } = player.story;
      const stake = stakeAt(LEVELS[level - 1]!);
      // Closing the page in the middle of the scene, and again right after it.
      const bookmark = { scene: 'broke-club', panel: 0, step: 1 };
      player.through.setPlace(0, bookmark);
      player.reopen();
      expect(player.sitBack().step).toBe('broke');
      expect(player.story.at.bookmark).toEqual(bookmark);
      expect([table(player), player.story.card]).toEqual([before, card]);
      player.playUntil(() => !player.isAt('broke'));
      player.reopen();
      const { story } = player;
      expect(player.sitBack()).toMatchObject({ step: 'bet', cash: stake });
      expect(table(player)).toEqual(before);
      expect(story).toMatchObject({ card, cash, owes: owes + stake, lent: stake });
      // The next time begins at its beginning.
      expect(story.at.bookmark).toBeNull();
    }
  });

  test('is a loan each time, however often it happens and however often the page is closed', () => {
    const [stays, leaves] = [0, 0.4].map((often) => {
      const player = new Player({ allIn: true, leaves: often }, 3, 7);
      player.playTo('report card');
      return player.story;
    });
    expect(leaves).toEqual(stays);
    const stake = stakeAt(LEVELS[2]!);
    expect(stays!.lent / stake).toBeGreaterThan(3);
    expect(stays!.owes).toBe(stays!.lent);
    expect(amountText(stake)).toBe('$200');
  });
});
