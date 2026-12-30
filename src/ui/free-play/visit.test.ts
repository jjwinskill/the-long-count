import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import {
  FREE_PLAY_UPGRADES,
  noNumbers,
  USUAL_TABLE,
  type TableChoice,
} from '../../progress/free-play.ts';
import { SaveSlot } from '../../progress/save.ts';
import { TALK_IN_FREE_PLAY } from '../game/dealer-words.ts';
import type { Sitting } from '../game/sitting.ts';
import { StandIn } from '../game/stand-in.ts';
import type { TableSettings } from '../levels/playthrough.ts';
import { Memory, Player } from '../levels/testing/robot.ts';
import { Regulars } from './testing/regular.ts';
import { isInHand, pickTable, Visit, type Free } from './visit.ts';

const PLACE = 'the-long-count.free-play';
const slot = (memory: Memory, who: string) =>
  new SaveSlot<Free>(memory, 'free-play', who, FREE_PLAY_UPGRADES);
const club: TableChoice = { ...USUAL_TABLE, rulesFrom: 'hot springs', decks: 1 };

const isBetween = ({ view }: Sitting) => view.step === 'bet';

/** Somebody at a table, on a page with settings that can be changed. */
function atTable(choice: TableChoice = USUAL_TABLE, set: Partial<TableSettings> = {}) {
  const memory = new Memory();
  const settings = { heat: true, talk: true, ...set };
  const open = (free: Free, who = 'one') => {
    const visit = new Visit(slot(memory, who), free, () => settings);
    const stage = new StandIn();
    const sitting = visit.sitAt(stage);
    return { visit, stage, sitting };
  };
  /** The page is closed, and opened again. */
  const again = (who = 'one') => {
    const found = slot(memory, 'looks').look();
    if (found.kind !== 'game') throw new Error(found.kind);
    return open(found.game, who);
  };
  return { memory, settings, open, again, ...open(pickTable(choice, 5, null)) };
}

describe('a page that’s closed in Free Play', () => {
  test('changes nothing about how an evening goes, however often it’s done', () => {
    for (const [decks, seed] of [
      [1, 31],
      [4, 32],
    ] as const) {
      const evening = (leaves: number) => {
        const regular = new Regulars(
          { ...USUAL_TABLE, decks, others: 3, asks: 'every hand' },
          seed,
          // The same moves either way, because leaving takes its chance from somewhere else.
          { knows: 1, leaves, walks: 0 },
        );
        regular.playHands(25);
        return regular;
      };
      const [stays, leaves] = [evening(0), evening(0.4)];
      expect(leaves.pages).toBeGreaterThan(stays.pages + 10);
      expect([...stays.problems, ...leaves.problems]).toEqual([]);
      expect(leaves.visit.free).toEqual(stays.visit.free);
    }
  });

  test('brings back the same cards to come and the same count, in the middle of a hand', () => {
    const { sitting, stage, visit, again } = atTable();
    for (let hand = 0; sitting.view.step !== 'play' && hand < 50; hand++) {
      sitting.addChip(dollars(25));
      sitting.deal();
      stage.playback.advance(60_000);
      if (sitting.view.step === 'insurance') sitting.insure(false);
      stage.playback.advance(60_000);
    }
    const before = structuredClone(visit.free);
    const back = again();
    expect(back.sitting.view).toMatchObject({ step: 'play', cash: sitting.view.cash });
    expect(back.sitting.view.aids).toEqual(sitting.view.aids);
    expect(back.sitting.saved.table.shoe).toEqual(sitting.saved.table.shoe);
    expect(structuredClone(back.visit.free)).toEqual(before);
    for (const one of [sitting, back.sitting]) one.play('hit');
    expect(back.sitting.saved.table).toEqual(sitting.saved.table);
  });

  test('never says how a hand ends before the cards have', () => {
    const { sitting, stage, visit } = atTable({ ...USUAL_TABLE, others: 0 });
    let hidden = 0;
    for (let hand = 0; hand < 30; hand++) {
      const before = visit.free.visit.won;
      sitting.addChip(dollars(25));
      sitting.deal();
      while (sitting.view.step !== 'bet') {
        if (sitting.view.step === 'insurance') sitting.insure(false);
        else if (sitting.view.step === 'play') sitting.play('stand');
        else if (sitting.view.step === 'watch') stage.playback.advance(100);
        if (isBetween(sitting)) break;
        expect(visit.free.visit.won).toBe(before);
        // The table knows, and nobody else does.
        if (sitting.saved.table.step === 'bets') hidden += 1;
      }
    }
    expect(hidden).toBeGreaterThan(100);
    expect(visit.free.visit.won).toBe(sitting.view.cash - dollars(2_500));
  });
});

describe('picking another table', () => {
  test('has new chips and new numbers, and the ones from before are in the sum', () => {
    const { visit, sitting, stage } = atTable();
    sitting.addChip(dollars(25));
    sitting.deal();
    for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
      stage.playback.advance(60_000);
      if (sitting.view.step === 'insurance') sitting.insure(false);
      if (sitting.view.step === 'play') sitting.play('stand');
    }
    const { won } = visit.free.visit;
    const next = pickTable({ ...club, smallestBet: dollars(5) }, 6, visit.free);
    expect(next).toMatchObject({ cash: dollars(500), seat: null, heat: null, tables: 0, seed: 6 });
    expect(next.visit).toEqual(noNumbers());
    expect(next.altogether).toEqual({ ...visit.free.altogether, won });
    expect(next.altogether.hands).toBe(1);
  });

  test('in the middle of a hand leaves the bet there, and picking one between two hands doesn’t', () => {
    const { visit, sitting, stage } = atTable();
    expect(isInHand(visit.free)).toBe(false);
    sitting.addChip(dollars(500));
    // It's still in front of the player, and nothing has been dealt.
    expect(isInHand(visit.free)).toBe(false);
    expect(pickTable(club, 6, visit.free).altogether.won).toBe(0);
    for (let hand = 0; hand < 40; hand++) {
      sitting.deal();
      stage.playback.advance(60_000);
      if (sitting.view.step === 'insurance') sitting.insure(false);
      stage.playback.advance(60_000);
      if (sitting.view.step === 'play') break;
      sitting.addChip(dollars(500));
    }
    const before = visit.free.altogether.won;
    expect(isInHand(visit.free)).toBe(true);
    expect(pickTable(club, 6, visit.free).altogether.won).toBe(before - dollars(500));
    // Only what's picked next has it. The table that was there is as it was.
    expect(visit.free.altogether.won).toBe(before);
  });

  test('says that nobody’s in a hand when they sit this one out', () => {
    const { visit, sitting, stage } = atTable();
    sitting.pull('sit out');
    stage.playback.advance(700);
    expect(sitting.view.step).toBe('watch');
    expect(isInHand(visit.free)).toBe(false);
  });
});

describe('a table that’s open on two pages', () => {
  test('is played on the one that was opened last, and nothing done on the other counts', () => {
    const { visit, sitting, stage, again, memory } = atTable();
    const other = again('two');
    let told = 0;
    visit.subscribe(() => (told += 1));
    const before = memory.getItem(PLACE);
    sitting.addChip(dollars(500));
    sitting.deal();
    stage.playback.advance(60_000);
    expect([visit.kept, told]).toEqual(['taken', 1]);
    visit.clearNumbers();
    visit.setAsks('every hand');
    visit.follow({ heat: false, talk: false });
    expect(memory.getItem(PLACE)).toBe(before);
    expect(other.visit.kept).toBe('kept');
    expect(other.sitting.view.cash).toBe(dollars(2_500));
  });
});

describe('what the player changes at the table', () => {
  test('is there the next time, and is what the next table begins with', () => {
    const { visit, sitting, again } = atTable();
    const aids = { ...USUAL_TABLE.aids, 'running count': 'gone' } as const;
    visit.setAids(aids);
    visit.setAsks('every hand');
    expect(sitting.view.aids.running).toBeNull();
    const back = again();
    expect(back.visit.free.choice).toEqual({ ...USUAL_TABLE, aids, asks: 'every hand' });
    expect(back.sitting.view.settings).toEqual(aids);
    back.sitting.pull('walk away');
    back.visit.getUp();
    expect(back.visit.sitAt(new StandIn()).view.settings).toEqual(aids);
    // What everybody begins with is nobody's to change.
    expect(USUAL_TABLE.asks).toBe('never');
  });

  test('in the settings goes for this table at once, and for one that was closed in between', () => {
    const { visit, sitting, settings, again } = atTable();
    expect(sitting.view.heat).not.toBeNull();
    settings.heat = false;
    visit.follow(settings);
    expect(sitting.view.heat).toBeNull();
    expect(again().sitting.view.heat).toBeNull();
    settings.heat = true;
    expect(again().sitting.view.heat).not.toBeNull();
  });

  test('never puts a stranger’s words in Virgil’s mouth, or the other way around', () => {
    const { sitting, stage, settings, again } = atTable(club);
    sitting.pull('drink');
    sitting.addChip(dollars(25));
    sitting.deal();
    stage.playback.advance(3_000);
    expect(sitting.view.heat!.chatter).not.toBeNull();
    settings.heat = false;
    const back = again();
    expect(back.sitting.view.dealer).toEqual({ name: 'Virgil', says: null });
  });
});

describe('Virgil', () => {
  test('deals where it’s Hot Springs, and nowhere else', () => {
    const dealers = (['hot springs', 'reno', 'las vegas', 'own'] as const).map((rulesFrom) => {
      const { sitting } = atTable({ ...club, rulesFrom }, { heat: false });
      return sitting.view.dealer?.name ?? null;
    });
    expect(dealers).toEqual(['Virgil', null, null, 'Virgil']);
    const { sitting } = atTable(club, { heat: false });
    expect(sitting.view.dealer!.says).toBe(TALK_IN_FREE_PLAY.hello);
    expect(atTable(club, { heat: false, talk: false }).sitting.view.dealer).toBeNull();
  });
});

test('the next table is the same again, with the chips, the count checks and what the pit has heard', () => {
  const { visit, sitting, stage } = atTable({ ...club, others: 3 });
  // Two bets that jump, so that there's something to remember.
  for (const chip of [25, 500, 25, 500]) {
    sitting.addChip(dollars(chip));
    sitting.deal();
    for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
      stage.playback.advance(60_000);
      if (sitting.view.step === 'insurance') sitting.insure(false);
      if (sitting.view.step === 'play') sitting.play('stand');
    }
  }
  visit.getUp();
  // Not before they've left.
  expect(visit.free.tables).toBe(0);
  const { cash } = sitting.view;
  const shoe = sitting.saved.table.shoe;
  sitting.pull('walk away');
  visit.getUp();
  expect(visit.free).toMatchObject({ tables: 1, cash, seat: null });
  const next = visit.sitAt(new StandIn());
  expect(next.view.cash).toBe(cash);
  expect(next.view.heat!.stage).not.toBe('elsewhere');
  expect(next.saved.table.seats.filter(Boolean)).toHaveLength(4);
  expect(next.saved.table.shoe).not.toEqual(shoe);
});

test('an evening of Free Play doesn’t change a letter of the Story, in the middle of a hand too', () => {
  const player = new Player({}, 7, 9);
  player.playToTable('play');
  const { memory } = player;
  const before = [...memory.texts];
  expect(before.map(([place]) => place)).toEqual(['the-long-count.game']);
  const how = { leaves: 0.1, changes: 0.1, walks: 0.05 };
  const regular = new Regulars(club, 77, how, {}, memory);
  regular.playHands(30);
  expect(regular.problems).toEqual([]);
  expect([...memory.texts].filter(([place]) => place !== PLACE)).toEqual(before);
  // And the Story can be played on, which doesn't change a letter of Free Play.
  const free = memory.getItem(PLACE);
  player.reopen();
  player.playTo('report card');
  expect(memory.getItem(PLACE)).toBe(free);
});
