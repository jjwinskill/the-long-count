import { describe, expect, test } from 'vitest';
import { cardsLeft, trueCount } from '../../counting/true-count.ts';
import { dollars } from '../../engine/money.ts';
import { seededRandom, type RandomSource } from '../../engine/shuffle.ts';
import { newHeat, stageOf } from '../../heat/heat.ts';
import type { Aid } from '../../progress/aids.ts';
import { findLevel, LEVELS } from '../../progress/levels.ts';
import { SaveSlot } from '../../progress/save.ts';
import { levelOf, newStory, OWN_CASH, wonAt } from '../../progress/story.ts';
import { cardWith, withSkills } from '../../progress/testing/notes.ts';
import { PLAYER, type Sitting } from '../game/sitting.ts';
import { StandIn } from '../game/stand-in.ts';
import { aids, anything } from '../game/testing/sit-down.ts';
import { cashIn, Playthrough, type Game, type SavedSeat } from './playthrough.ts';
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
    first.follow({ heat: false, talk: false });
    expect(second.story.seat!.sitting.table.seats[2]!.cash).toBe(dollars(2_000));
    expect(slot(memory, 'three').look()).toEqual({ kind: 'game', game: second.story });
    expect(second.kept).toBe('kept');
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

describe('the table of a level', () => {
  /** Sits down at a level, in a game with these changes: before the level, and right at its table. */
  const sitDownAt = (
    level: number,
    { heat = true, ...change }: Omit<Partial<Game>, 'heat'> & { heat?: Game['heat'] | boolean } = {},
    atTheTable: (story: Game) => void = () => {},
  ) => {
    const story = { ...newStory({ name: 'Sam', seed: 5 }, level), ...change } as Game;
    if (typeof heat === 'object') story.heat = heat;
    const slot = new SaveSlot<Game>(new Memory(), 'game', 'one');
    const through = new Playthrough(slot, story, null, () => ({ heat: heat !== false, talk: true }));
    through.goOn();
    atTheTable(story);
    const stage = new StandIn();
    return { through, stage, sitting: through.sitAt(stage) };
  };
  /** Plays on, with this for a move whenever there's one to make. */
  const playOn = (
    { sitting, stage }: ReturnType<typeof sitDownAt>,
    isThere: () => boolean,
    move: (sitting: Sitting, random: RandomSource) => (() => void) | null = anything,
  ) => {
    for (let moves = 0; !isThere(); moves++) {
      if (moves > 3_000) throw new Error('It never came to that');
      move(sitting, seededRandom(moves))?.();
      stage.playback.advance(60_000);
    }
  };
  /** Nobody is thrown out in the middle of these. */
  const unwatched = { heat: false } as const;
  /** How the play advice helps with the first hand that needs any. */
  const adviceAt = (level: number, broughtBack: Aid[]) => {
    const table = sitDownAt(level, { broughtBack, ...unwatched });
    playOn(table, () => table.sitting.view.step === 'play');
    return table.sitting.view.aids.play;
  };

  test('has its rules, its bets, its players and its pit boss, and the player’s own money', () => {
    const seen = LEVELS.map(({ level }) => {
      // Enough for any level.
      const { sitting } = sitDownAt(level, { cash: dollars(54_321) });
      const { table } = sitting.saved;
      const [boss] = sitting.view.heat?.words.split(' is ') ?? [null];
      return [
        table.rules,
        table.smallestBet,
        table.seats.filter((seat, place) => seat && place !== PLAYER).length,
        table.seats[PLAYER]!.cash,
        boss,
      ];
    });
    const bosses = [null, null, null, null, null, null, 'Gus', 'Gus', 'Mr. Pruitt'];
    expect(seen).toEqual(
      LEVELS.map(({ rules, smallestBet, others, money }, place) => [
        rules,
        smallestBet,
        others,
        money === 'matchsticks' ? dollars(200) : dollars(54_321),
        bosses[place],
      ]),
    );
  });

  test('has the help there is at the time, and what came back helps with every play', () => {
    const settings = (level: number, broughtBack: Aid[] = []) =>
      sitDownAt(level, { broughtBack }).sitting.view.settings;
    expect(settings(3)).toMatchObject({ 'running count': 'always', 'bet advice': 'gone' });
    expect(settings(9)).toEqual(aids('gone'));
    expect(settings(9, ['bet advice'])).toEqual(aids('gone', { 'bet advice': 'always' }));
    // At level 8 it's only for the new plays, until somebody has failed on the others too.
    expect(adviceAt(8, [])).toBe('by the chart');
    expect(adviceAt(8, ['play advice'])).toHaveProperty('best');
    expect(adviceAt(9, ['play advice'])).toHaveProperty('best');
  });

  test('keeps to the first 20 hands of help, even if some of them don’t count any more', () => {
    const after = (dealt: number, hands: number) => {
      const { sitting } = sitDownAt(8, {}, ({ card }) => Object.assign(card, { dealt, hands }));
      return sitting.view.settings['play advice'];
    };
    expect([after(19, 19), after(20, 0)]).toEqual(['always', 'on request']);
  });

  test('has the bets of its level: by the running count at level 5, and by the true count after it', () => {
    /** What it's best to bet at a running count of 2, in smallest bets. */
    const adviceAtTwo = (level: number) => {
      const table = sitDownAt(level, unwatched);
      const { sitting } = table;
      playOn(table, () => {
        const { count, table: now } = sitting.saved;
        // With more than a deck and a half left at level 6, that's a true count of 1.
        const early = now.rules.decks === 1 || cardsLeft(now).inShoe > 78;
        return sitting.view.step === 'bet' && count.running === 2 && early;
      });
      return sitting.view.aids.bet! / sitting.smallestBet;
    };
    expect([5, 6].map(adviceAtTwo)).toEqual([3, 1]);
  });

  test('judges a true count as its level does: one off is fine at level 7, and not at level 8', () => {
    /** The first true count of a game, answered with one too many. */
    const oneOff = (level: number, seed: number) => {
      const table = sitDownAt(level, { ...unwatched, seed });
      const { sitting } = table;
      playOn(table, () => {
        const { check } = sitting.view;
        return check?.question === 'true count' && !check.verdict;
      });
      const { count, table: now } = sitting.saved;
      sitting.answer(trueCount(count.running, cardsLeft(now).inShoe) + 1);
      return sitting.view.check!.verdict!.grade.right;
    };
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8];
    // It isn't asked for often at level 7.
    const few = seeds.slice(0, 3);
    expect(few.filter((seed) => oneOff(7, seed))).toEqual(few);
    // Now and then the tray can be read two ways, and then both are right at level 8 too.
    expect(seeds.filter((seed) => oneOff(8, seed)).length).toBeLessThan(5);
  });

  test('gets the hands until the next count check from the last one, and what is known there', () => {
    const { through, sitting } = sitDownAt(8, {}, (story) => {
      Object.assign(story, { heat: { ...newHeat(), suspicion: 55 }, handsToGo: 3 });
    });
    expect([sitting.handsToGo, sitting.view.heat!.stage]).toEqual([3, 'closer']);
    // Whoever walks away takes the number along too.
    sitting.pull('walk away');
    through.getUp();
    expect(through.story.handsToGo).toBe(3);
  });

  test('is dealt from a shoe that no other table gets, in this game or in another one', () => {
    const shoes = new Set<string>();
    const shoeAt = (sitting: Sitting) =>
      sitting.saved.table.shoe.map(({ rank, suit }) => rank + suit).join('');
    for (const seed of [5, 6]) {
      const { through, sitting } = sitDownAt(8, { seed });
      shoes.add(shoeAt(sitting));
      for (let table = 0; table < 2; table++) {
        through.sitAt(new StandIn()).pull('walk away');
        through.getUp();
        shoes.add(shoeAt(through.sitAt(new StandIn())));
      }
    }
    expect(shoes.size).toBe(6);
  });

  test('keeps what the stranger says apart from the cards and the count checks', () => {
    const table = sitDownAt(8, { heat: { ...newHeat(), suspicion: 55 } });
    const { sitting, through } = table;
    sitting.pull('drink');
    sitting.addChip(1);
    sitting.deal();
    playOn(table, () => sitting.view.heat?.chatter !== null);
    expect(through.story.seat!.drawn.chatter).toBe(1);
  });

  test('says matchsticks in the kitchen, and lends as many as everybody starts with', () => {
    const table = sitDownAt(1);
    const { sitting, through } = table;
    const said: string[] = [];
    sitting.subscribe(() => said.push(sitting.view.says.words));
    // Everything on every hand, for as long as it takes.
    playOn(
      table,
      () => sitting.view.step === 'broke',
      (_, random) => {
        const { step, bet, most } = sitting.view;
        if (step !== 'bet') return anything(sitting, random);
        return bet > 0 ? () => sitting.deal() : () => sitting.addChip(most);
      },
    );
    expect(said.join(' ')).toContain('Bet: 200 matchsticks.');
    expect(said.join(' ')).not.toContain('$');
    sitting.buyIn();
    expect(sitting.view.cash).toBe(dollars(200));
    expect(through.story.lent).toBe(dollars(200));
  });

  test('loses only the shoe that’s left, and says how many hands that is before the player goes on', () => {
    const table = sitDownAt(7);
    const { through, sitting } = table;
    const { card } = through.story;
    // A shoe lasts for four or five hands here, so this is well into the third.
    playOn(table, () => {
      const { step, bet } = sitting.view;
      return card.dealt >= 11 && card.shoe.hands > 0 && step === 'bet' && bet === 0;
    });
    const { dealt } = card;
    const lost = card.shoe.hands;
    expect(lost).toBeLessThan(6);
    expect(through.leaving.lost).toBe(0);
    sitting.pull('walk away');
    while (sitting.view.check) {
      if (sitting.view.check.verdict) sitting.carryOn();
      else sitting.answer(0);
    }
    expect(through.leaving).toEqual({ isLevelOver: false, lost });
    // Asking doesn't take anything yet.
    expect(card.hands).toBe(dealt);
    through.getUp();
    expect([card.hands, card.dealt]).toEqual([dealt - lost, dealt]);
  });

  test('isn’t the last one if it only seems to be enough with the shoe that’s left', () => {
    /** Leaves with everything there has to be, this many hands of it from the shoe that isn't over. */
    const leave = (hands: number) => {
      const { through, sitting } = sitDownAt(7);
      const card = withSkills(
        findLevel(7),
        cardWith(findLevel(7), { counts: [20, 0], bets: [60, 0], plays: [60, 0] }),
      );
      card.shoe = { hands, right: [] };
      (through.story as Game).card = card;
      sitting.addChip(1);
      sitting.pull('walk away');
      const { isLevelOver } = through.leaving;
      through.getUp();
      return [isLevelOver, through.story.step];
    };
    expect(leave(0)).toEqual([true, 'report card']);
    expect(leave(1)).toEqual([false, 'table']);
  });
});

describe('the pit boss', () => {
  /** At the table of a level, with settings that can be changed. */
  const withSettings = (level: number) => {
    const memory = new Memory();
    const settings = { heat: true, talk: true };
    const story = newStory<SavedSeat>({ name: 'Sam', seed: 21 }, level);
    const page = (from: Game) =>
      new Playthrough(new SaveSlot<Game>(memory, 'game', 'one'), from, null, () => settings);
    const through = page(story);
    through.goOn();
    return { memory, settings, page, through };
  };

  test('goes by the player’s settings at every table, and changes with them at once', () => {
    const { settings, page, through } = withSettings(7);
    const sitting = through.sitAt(new StandIn());
    expect(sitting.view.heat).not.toBeNull();
    settings.heat = false;
    through.follow(settings);
    expect(sitting.view.heat).toBeNull();
    // On the next page, and at the next table.
    const again = page(structuredClone(through.story));
    expect(again.sitAt(new StandIn()).view.heat).toBeNull();
    settings.heat = true;
    again.follow(settings);
    const back = again.sitAt(new StandIn());
    expect(back.view.heat).not.toBeNull();
    back.pull('walk away');
    again.getUp();
    settings.heat = false;
    expect(again.sitAt(new StandIn()).view.heat).toBeNull();
  });

  test('isn’t there before level 7, whatever the setting is', () => {
    const { settings, through } = withSettings(6);
    const sitting = through.sitAt(new StandIn());
    through.follow(settings);
    expect(sitting.view.heat).toBeNull();
  });

  test('can be switched off and on without a letter of the saved game changing', () => {
    const { memory, settings, through } = withSettings(7);
    const stage = new StandIn();
    const sitting = through.sitAt(stage);
    // A bet that jumps, so that there's something to see in the pit.
    for (const chip of [25, 500]) {
      sitting.addChip(dollars(chip));
      sitting.deal();
      for (let move = 0; move < 20 && sitting.view.step !== 'bet'; move++) {
        stage.playback.advance(60_000);
        anything(sitting, seededRandom(move))?.();
      }
    }
    const before = memory.getItem('the-long-count.game');
    for (const heat of [false, true]) {
      through.follow({ ...settings, heat, talk: heat });
      expect(sitting.view.heat !== null).toBe(heat);
      expect(memory.getItem('the-long-count.game')).toBe(before);
    }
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

describe('what comes before a level', () => {
  /** What somebody would find who opened the page now. */
  const kept = (player: Player) => {
    player.reopen();
    const { level, step, at, known } = player.story;
    return { level, step, at, known };
  };

  test('goes on part by part, with the lessons that aren’t needed kept for later', () => {
    const player = new Player({}, 1, 5);
    player.through.setPlace(0, { panel: 2 });
    expect(kept(player)).toMatchObject({ at: { part: 0, bookmark: { panel: 2 } }, known: [] });
    player.through.finishPart(0);
    expect(kept(player)).toMatchObject({ at: { part: 1, bookmark: null }, known: [] });
    player.through.finishPart(1, ['aces', 'insurance']);
    expect(kept(player)).toMatchObject({ at: { part: 2 }, known: ['aces', 'insurance'] });
    // The lessons after that don't know anything about it, and take nothing back.
    player.through.finishPart(2);
    expect(kept(player)).toMatchObject({ at: { part: 3 }, known: ['aces', 'insurance'] });
  });

  test('is all over at once for somebody who knows what the level teaches', () => {
    const player = new Player({}, 1, 5);
    player.through.setPlace(1, ['stand']);
    player.through.skipLevel();
    expect(kept(player)).toEqual({
      level: 2,
      step: 'lesson',
      at: { part: 0, bookmark: null },
      known: [],
    });
    player.playTo('report card');
    expect(player.story.level).toBe(2);
  });
});
