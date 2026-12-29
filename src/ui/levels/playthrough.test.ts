import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { stageOf } from '../../heat/heat.ts';
import { LEVELS } from '../../progress/levels.ts';
import { SaveSlot } from '../../progress/save.ts';
import { levelOf, newStory, OWN_CASH, wonAt } from '../../progress/story.ts';
import { StandIn } from '../game/stand-in.ts';
import { anything } from '../game/testing/sit-down.ts';
import { cashIn, Playthrough, type Game } from './playthrough.ts';
import { Memory, Player, type Robot } from './testing/robot.ts';

const NUMBERS = LEVELS.map(({ level }) => level);

/** Plays one level to its report card. */
function play(robot: Robot, level: number, seed: number): Player {
  const player = new Player(robot, level, seed);
  player.playTo('report card');
  return player;
}

test('somebody who’s good gets from the kitchen to Calloway’s with every dollar accounted for', () => {
  const player = new Player({ leaves: 0.02 }, 1, 1964);
  let [cash, won, paid] = [OWN_CASH, 0, 0];
  for (const level of NUMBERS) {
    player.playTo('report card');
    const { story } = player;
    expect([level, story.level]).toEqual([level, level]);
    if (levelOf(story).money === 'dollars') won += wonAt(story);
    player.playTo(level < 3 ? 'lesson' : 'montage');
    paid += player.story.paid;
  }
  cash += won + paid + player.story.owes;
  expect(player.story.cash).toBe(cash);
  expect(player.story.cash).toBeGreaterThanOrEqual(dollars(200_000));
  player.playTo('the end for now');
});

describe('a page that’s closed', () => {
  test('changes nothing about how a level goes, whenever and however often it’s done', () => {
    for (const [level, seed] of [
      [3, 11],
      [7, 12],
      [9, 13],
    ] as const) {
      const robot: Robot = { pulls: { often: 0.1 }, neverDivides: true };
      const [stays, leaves] = [robot, { ...robot, leaves: 0.3 }].map((one) =>
        play(one, level, seed),
      );
      expect(leaves!.story).toEqual(stays!.story);
      expect(stays!.story.card.wrong.length).toBeGreaterThan(level === 3 ? -1 : 0);
    }
  });

  test('has everything saved after every single change', () => {
    const player = new Player({}, 7, 5);
    for (const step of ['table', 'report card', 'montage', 'lesson'] as const) {
      player.playTo(step);
      const before = structuredClone(player.story);
      player.reopen();
      expect(player.story).toEqual(before);
    }
  });
});

describe('a game that’s open on two pages', () => {
  const slot = (memory: Memory, who: string) => new SaveSlot<Game>(memory, 'game', who);

  test('is played on the one that was opened last, and the other stops', () => {
    const memory = new Memory();
    const first = new Playthrough(slot(memory, 'one'), newStory({ name: 'Sam', seed: 1 }, 6));
    first.goOn();
    const stage = new StandIn();
    const sitting = first.sitAt(stage);
    const found = slot(memory, 'two').look();
    const second = new Playthrough(slot(memory, 'two'), (found as { game: Game }).game);
    let told = 0;
    first.subscribe(() => (told += 1));

    // Whatever is bet and lost on the first page now has never happened.
    sitting.addChip(dollars(2_000));
    sitting.deal();
    stage.playback.advance(60_000);
    expect(first.kept).toBe('taken');
    expect(told).toBe(1);
    first.goOn();
    first.setHeat(false);
    expect(second.story.seat!.sitting.table.seats[2]!.cash).toBe(dollars(2_000));
    expect(slot(memory, 'three').look()).toEqual({ kind: 'game', game: second.story });
    expect([second.kept, second.story.settings.heat]).toEqual(['kept', true]);
  });

  test('notices as soon as it looks, without having to save anything', () => {
    const memory = new Memory();
    const first = new Playthrough(slot(memory, 'one'), newStory({ name: 'Sam', seed: 1 }));
    first.look();
    expect(first.kept).toBe('kept');
    new Playthrough(slot(memory, 'two'), newStory({ name: 'Lee', seed: 2 }));
    first.look();
    expect(first.kept).toBe('taken');
  });

  test('goes on without being saved where nothing can be', () => {
    const through = new Playthrough(
      new SaveSlot<Game>(null, 'game', 'one'),
      newStory({ name: 'Sam', seed: 1 }),
    );
    expect(through.kept).toBe('not kept');
    through.goOn();
    expect([through.story.step, through.kept]).toEqual(['table', 'not kept']);
  });
});

describe('the pit boss', () => {
  test('stays switched off at the next table, at the next level and on the next page', () => {
    const player = new Player({}, 7, 21);
    player.playTo('table');
    player.through.setHeat(false);
    expect(player.story.settings.heat).toBe(false);
    player.playTo('report card');
    player.reopen();
    player.playTo('table');
    expect(player.story.level).toBe(8);
    const sitting = player.through.sitAt(new StandIn());
    expect(sitting.view.heat).toBeNull();
    // And back on, at once and at this very table.
    player.through.setHeat(true);
    expect(sitting.view.heat).not.toBeNull();
  });

  test('isn’t there before level 7, whatever the setting is', () => {
    const player = new Player({}, 6, 21);
    player.playTo('table');
    const sitting = player.through.sitAt(new StandIn());
    player.through.setHeat(true);
    expect(sitting.view.heat).toBeNull();
  });
});

describe('starting a level over', () => {
  /** Sits down at level 7 and bets this much. */
  const withABet = (bet: number) => {
    const player = new Player({}, 7, 33);
    player.playTo('table');
    const stage = new StandIn();
    const sitting = player.through.sitAt(stage);
    sitting.addChip(dollars(bet));
    return { player, stage, sitting };
  };

  test('in the middle of a hand leaves the bet on the table, and Earl lends what’s missing', () => {
    const { player, sitting, stage } = withABet(1_000);
    sitting.deal();
    while (sitting.view.step === 'watch') stage.playback.advance(100);
    expect(['play', 'insurance']).toContain(sitting.view.step);
    player.through.startLevelOver();
    expect(player.story).toMatchObject({ step: 'lesson', cash: dollars(4_000), owes: 0 });
    player.through.goOn();
    expect(player.story).toMatchObject({ cash: dollars(5_000), owes: dollars(1_000) });
  });

  test('before the hand is dealt gives the bet back, and nobody in the pit forgets', () => {
    const { player, sitting, stage } = withABet(25);
    for (const bet of [25, 200, 25, 200, 25, 200]) {
      sitting.clearBet();
      sitting.addChip(dollars(bet));
      sitting.deal();
      for (let step = 0; step < 20; step++) {
        stage.playback.advance(60_000);
        if (sitting.view.step === 'play') sitting.play('stand');
        if (sitting.view.step === 'insurance') sitting.insure(false);
        if (sitting.view.step === 'check') {
          sitting.answer(0);
          sitting.carryOn();
        }
      }
    }
    expect(stageOf(sitting.saved.heat)).not.toBe('elsewhere');
    const cash = sitting.view.cash;
    sitting.addChip(dollars(100));
    player.through.startLevelOver();
    expect(player.story.cash).toBe(cash);
    player.through.goOn();
    const next = player.through.sitAt(new StandIn());
    expect(next.saved.heat.suspicion).toBeGreaterThan(0);
  });
});

test('the money of a game that’s put away is what the player would get up with', () => {
  const player = new Player({}, 6, 5);
  expect(cashIn(player.story)).toBe(dollars(2_000));
  player.playTo('table');
  const stage = new StandIn();
  const sitting = player.through.sitAt(stage);
  sitting.addChip(dollars(100));
  // A bet that's only been put down is still theirs, and one that's been dealt isn't.
  expect(cashIn(player.story)).toBe(dollars(2_000));
  sitting.deal();
  expect(player.story.seat!.sitting.table.step).not.toBe('bets');
  expect(cashIn(player.story)).toBe(dollars(1_900));
  // Matchsticks aren't money.
  const kitchen = new Player({}, 1, 5);
  kitchen.playTo('table');
  const table = kitchen.through.sitAt(new StandIn());
  // There are as many matchsticks as dollars, until some of them are bet.
  table.addChip(dollars(25));
  table.deal();
  expect(cashIn(kitchen.story)).toBe(OWN_CASH);
});

test('somebody who goes broke is lent more, over and over, and the level still comes to an end', () => {
  const player = play({ allIn: true }, 6, 41);
  const { story } = player;
  expect(story.lent).toBeGreaterThanOrEqual(dollars(2_000));
  expect(story.owes).toBe(story.lent);
  expect(story.cash).toBe(dollars(2_000) + story.owes + wonAt(story));
  // Betting everything at a bad count isn't right, so they try again with what it takes.
  player.playTo('table');
  expect(player.story.cash).toBeGreaterThanOrEqual(dollars(2_000));
  // Matchsticks run out too, and nobody owes any.
  const kitchen = play({ allIn: true }, 1, 42).story;
  expect(kitchen.lent).toBeGreaterThan(0);
  expect([kitchen.owes, kitchen.cash]).toEqual([0, OWN_CASH]);
});

test('the first shoe can be another one, for trying a level out, and only that one', () => {
  const asked: number[] = [];
  const through = new Playthrough(
    new SaveSlot<Game>(new Memory(), 'trial', 'one'),
    newStory({ name: 'Sam', seed: 1 }, 6),
    (cards) => {
      asked.push(cards.length);
      return cards;
    },
  );
  through.goOn();
  const shoe = () => through.story.seat!.sitting.table.shoe.slice(0, 3).map(({ rank }) => rank);
  const stage = new StandIn();
  const sitting = through.sitAt(stage);
  // The cards as they come out of the box.
  expect(shoe()).toEqual(['2', '3', '4']);
  // The next shoe at the same table is shuffled like any other.
  const once = through.story.seat!.drawn.cards;
  for (let move = 0; through.story.seat!.drawn.cards === once; move++) {
    anything(sitting, seededRandom(move))?.();
    stage.playback.advance(60_000);
  }
  expect(asked).toEqual([104]);
  through.sitAt(new StandIn());
  through.startLevelOver();
  through.goOn();
  through.sitAt(new StandIn());
  expect(shoe()).not.toEqual(['2', '3', '4']);
  expect(asked).toEqual([104]);
});
