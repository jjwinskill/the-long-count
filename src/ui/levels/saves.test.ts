import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { UPGRADES } from '../../progress/save.ts';
import { CHATTER } from '../game/pit-words.ts';
import { Player } from './testing/robot.ts';

const FOLDER = 'src/ui/levels/testing/saves';
const SAVES = readdirSync(FOLDER);

/**
 * Games that were really played on the page, in every version there has been. `node
 * e2e/keep-a-save.ts` adds the next version's, and nobody ever changes one that's there.
 */
describe('a game that was saved by any version so far', () => {
  test('is kept here for every version', () => {
    const versions = SAVES.map((file) => Number(/^version-(\d+)-/.exec(file)![1]));
    const all = Array.from({ length: UPGRADES.length + 1 }, (_, index) => index + 1);
    expect([...new Set(versions)].toSorted((one, other) => one - other)).toEqual(all);
  });

  test('still opens at the table, and can be played on to the next level', () => {
    for (const file of SAVES) {
      const player = new Player({}, 1, 1);
      player.load(readFileSync(`${FOLDER}/${file}`, 'utf8'));
      const { story } = player;
      expect([file, story.step, story.level, story.from]).toEqual([file, 'table', 8, 8]);
      const { hands } = story.card;
      player.playTo('report card');
      // The level had sixty hands when the first of these were saved, and it has forty now.
      expect(player.story.card.hands).toBeGreaterThan(hands + 30);
      player.playTo('lesson');
      expect(player.story.tables).toBeGreaterThan(0);
    }
  });
});

describe('the saves of version 1', () => {
  const opened = (name: string) => {
    const player = new Player({}, 1, 1);
    player.load(readFileSync(`${FOLDER}/version-1-${name}.txt`, 'utf8'));
    return { view: player.sitBack(), story: player.story };
  };

  test('open in the middle of a hand, with the stranger still talking', () => {
    const { view, story } = opened('in-a-hand');
    expect(view).toMatchObject({ step: 'watch', heat: { stage: 'closer' } });
    expect(CHATTER).toContain(view.heat!.chatter);
    // $25 and $500 in turn. The bet of this hand is on the table already.
    expect(story.card.staked.map(({ bet }) => bet)).toEqual([1, 20, 1, 20]);
    expect(story.seat!.sitting.table.seats[2]!.hands[0]!.bet).toBe(dollars(500));
  });

  test('open at the wrong answer that was given, with the cards to go through again', () => {
    const { view, story } = opened('after-a-wrong-count');
    const { verdict } = view.check!;
    expect(verdict!.grade).toMatchObject({ right: false, answer: 17 });
    expect(verdict!.again!.steps.length).toBeGreaterThan(0);
    expect(story.card.wrong.at(-1)!.note.type).toBe('count-check');
  });
});
