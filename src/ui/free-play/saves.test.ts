import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { FREE_PLAY_UPGRADES } from '../../progress/free-play.ts';
import { SaveSlot } from '../../progress/save.ts';
import { CHATTER } from '../game/pit-words.ts';
import { StandIn } from '../game/stand-in.ts';
import { anything } from '../game/testing/sit-down.ts';
import { Memory } from '../levels/testing/robot.ts';
import { Visit, type Free } from './visit.ts';

const FOLDER = 'src/ui/free-play/testing/saves';
const SAVES = readdirSync(FOLDER);

/** Opens a table that was really played at on the page, as it was written down then. */
function opened(file: string) {
  const memory = new Memory();
  memory.setItem('the-long-count.free-play', readFileSync(`${FOLDER}/${file}`, 'utf8'));
  const slot = new SaveSlot<Free>(memory, 'free-play', 'one', FREE_PLAY_UPGRADES);
  const found = slot.look();
  if (found.kind !== 'game') throw new Error(`${file} is ${found.kind}`);
  const visit = new Visit(slot, found.game, () => ({ heat: true, talk: true }));
  const stage = new StandIn();
  return { visit, stage, sitting: visit.sitAt(stage) };
}

/**
 * `node e2e/keep-a-save.ts free-play` adds the next version's, and nobody ever changes one that's
 * there. A table in Free Play is saved the same way as one in the Story, so a change to that needs
 * an upgrade for both.
 */
describe('a table that was saved by any version so far', () => {
  test('is kept here for every version', () => {
    const versions = SAVES.map((file) => Number(/^version-(\d+)-/.exec(file)![1]));
    const all = Array.from({ length: FREE_PLAY_UPGRADES.length + 1 }, (_, index) => index + 1);
    expect([...new Set(versions)].toSorted((one, other) => one - other)).toEqual(all);
  });

  test('still opens where it was left, and can be played on', () => {
    for (const file of SAVES) {
      const { visit, stage, sitting } = opened(file);
      const { choice, visit: numbers, altogether } = structuredClone(visit.free);
      expect(choice).toMatchObject({ decks: 2, rulesFrom: 'own', asks: 'every hand' });
      expect(choice.own.blackjackPays).toBe('6-to-5');
      expect(numbers.hands).toBeGreaterThanOrEqual(4);
      expect(altogether).toEqual(numbers);
      const random = seededRandom(5);
      for (let moves = 0; visit.free.visit.hands < numbers.hands + 30; moves++) {
        if (moves > 3_000) throw new Error(`${file} never goes on`);
        if (sitting.view.step === 'over') break;
        anything(sitting, random)?.();
        stage.playback.advance(60_000);
      }
      expect(visit.kept).toBe('kept');
      expect(visit.free.visit.hands).toBeGreaterThan(numbers.hands + 5);
    }
  });
});

test('the saves of version 1 open in the middle of a hand, and at a wrong answer', () => {
  const inAHand = opened('version-1-in-a-hand.txt');
  expect(inAHand.sitting.view).toMatchObject({ step: 'watch', heat: { stage: 'closer' } });
  expect(CHATTER).toContain(inAHand.sitting.view.heat!.chatter);
  expect(inAHand.sitting.saved.table.seats[2]!.hands[0]!.bet).toBe(dollars(500));
  const { verdict } = opened('version-1-after-a-wrong-count.txt').sitting.view.check!;
  expect(verdict).toMatchObject({ question: 'decks left', grade: { right: false, answer: 17 } });
});
