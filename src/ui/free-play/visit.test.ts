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
import {
  isInHand,
  isSameTable,
  losesBet,
  pickTable,
  Visit,
  waitingAt,
  type Free,
} from './visit.ts';

const PLACE = 'the-long-count.free-play';
const slot = (memory: Memory, who: string) =>
  new SaveSlot<Free>(memory, 'free-play', who, FREE_PLAY_UPGRADES);
const club: TableChoice = { ...USUAL_TABLE, rulesFrom: 'hot springs', decks: 1 };

const isBetween = ({ view }: Sitting) => view.step === 'bet';

/** Somebody at a table, on a page with settings that can be changed. */
function atTable(choice: TableChoice = USUAL_TABLE, set: Partial<TableSettings> = {}, seed = 5) {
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
  return { memory, settings, open, again, ...open(pickTable(choice, seed, null)) };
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
    expect([isInHand(visit.free), losesBet(visit.free)]).toEqual([true, true]);
    expect(pickTable(club, 6, visit.free).altogether.won).toBe(before - dollars(500));
    // Only what's picked next has it. The table that was there is as it was.
    expect(visit.free.altogether.won).toBe(before);
  });

  test('while the last cards are coming counts that hand the way it ends', () => {
    const won = new Set<number>();
    for (let seed = 1; seed <= 30; seed++) {
      const { visit, sitting, stage } = atTable(USUAL_TABLE, {}, seed);
      sitting.addChip(dollars(100));
      sitting.deal();
      for (let moves = 0; moves < 3 && sitting.view.step !== 'bet'; moves++) {
        stage.playback.advance(60_000);
        if (sitting.view.step === 'insurance') sitting.insure(false);
        else if (sitting.view.step === 'play') {
          sitting.play('stand');
          break;
        }
      }
      if (sitting.view.step !== 'watch') continue;
      // Nothing on the screen says so yet.
      expect([isInHand(visit.free), losesBet(visit.free)]).toEqual([true, false]);
      expect(visit.free.altogether.won).toBe(0);
      const next = pickTable(club, 6, visit.free).altogether.won;
      stage.playback.advance(60_000);
      expect(isInHand(visit.free)).toBe(false);
      expect(next).toBe(visit.free.altogether.won);
      won.add(Math.sign(next));
    }
    expect([...won].sort()).toEqual([-1, 0, 1]);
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

describe('help that’s on the table', () => {
  const asksForIt = { ...USUAL_TABLE.aids, 'running count': 'on request' } as const;
  const table: TableChoice = { ...USUAL_TABLE, aids: asksForIt, asks: 'every hand' };

  /** Plays until the table is as wanted. */
  function until({ sitting, stage }: ReturnType<typeof atTable>, step: Sitting['view']['step']) {
    for (let moves = 0; moves < 200 && sitting.view.step !== step; moves++) {
      if (sitting.view.step === 'bet') {
        sitting.addChip(dollars(25));
        sitting.deal();
      } else if (sitting.view.step === 'insurance') sitting.insure(false);
      else if (sitting.view.step === 'play') sitting.play('stand');
      else if (sitting.view.check?.verdict) sitting.carryOn();
      else if (sitting.view.check) sitting.answer(0);
      if (sitting.view.step !== step) stage.playback.advance(60_000);
    }
    expect(sitting.view.step).toBe(step);
  }

  test('counts for the next bet when it was asked for while the last cards were coming', () => {
    const at = atTable({ ...table, asks: 'never' });
    const { sitting, stage, visit } = at;
    until(at, 'play');
    sitting.play('stand');
    expect(sitting.view.step).toBe('watch');
    sitting.askFor('running count');
    stage.playback.advance(60_000);
    // It's still there when the player bets again.
    expect([sitting.view.step, sitting.view.aids.running]).toEqual(['bet', expect.any(Number)]);
    const { asked } = visit.free.visit.bets.helped;
    sitting.addChip(dollars(25));
    sitting.deal();
    expect(visit.free.visit.bets.helped.asked).toBe(asked + 1);
  });

  test('is no help with a count check that it wasn’t there for', () => {
    const at = atTable({ ...table, aids: { ...asksForIt, 'card values': 'gone' } });
    const { sitting, visit } = at;
    until(at, 'check');
    visit.setAids({ ...asksForIt, 'running count': 'always', 'card values': 'gone' });
    visit.setAids({ ...asksForIt, 'running count': 'always', 'card values': 'always' });
    expect(sitting.view.aids.running).toBeNull();
    sitting.answer(-19);
    const { alone, helped } = visit.free.visit.counts;
    expect([alone.asked, helped.asked]).toEqual([1, 0]);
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

test('clearing the results in the middle of a hand keeps that hand with its money', () => {
  const { visit, sitting, stage } = atTable({ ...USUAL_TABLE, others: 0 });
  for (let moves = 0; moves < 40 && sitting.view.step !== 'play'; moves++) {
    if (sitting.view.step === 'bet') {
      sitting.addChip(dollars(25));
      sitting.deal();
    } else if (sitting.view.step === 'insurance') sitting.insure(false);
    stage.playback.advance(60_000);
  }
  visit.clearNumbers();
  expect(visit.free.visit).toEqual({ ...noNumbers(), hands: 1 });
  const before = sitting.view.cash + dollars(25);
  sitting.play('hit');
  for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
    stage.playback.advance(60_000);
    if (sitting.view.step === 'play') sitting.play('hit');
  }
  expect(visit.free.visit).toMatchObject({ hands: 1, won: sitting.view.cash - before });
  // Between two hands there's nothing left of it.
  visit.clearNumbers();
  expect(visit.free.visit).toEqual(noNumbers());
});

test('help that’s changed before going back to a table is there, and what was picked for another one isn’t', () => {
  const first = atTable({ ...USUAL_TABLE, asks: 'now and then' });
  // The next question is still some hands away.
  expect(first.sitting.saved.checks.handsToGo).toBeGreaterThan(1);
  first.sitting.addChip(dollars(25));
  first.sitting.deal();
  first.stage.playback.advance(60_000);
  const before = structuredClone(first.visit.free);
  const aids = { ...USUAL_TABLE.aids, 'running count': 'gone', 'play advice': 'always' } as const;

  const found = slot(first.memory, 'looks').look();
  if (found.kind !== 'game') throw new Error(found.kind);
  const again = new Visit(slot(first.memory, 'later'), found.game, () => first.settings);
  again.setHelp({ aids, asks: 'every hand' });
  const stage = new StandIn();
  const sitting = again.sitAt(stage);
  expect(sitting.view.settings).toEqual(aids);
  expect(again.free.choice).toEqual({ ...USUAL_TABLE, aids, asks: 'every hand' });
  expect(sitting.saved.table).toEqual(before.seat!.sitting.table);
  stage.playback.advance(60_000);
  for (let moves = 0; moves < 9 && sitting.view.step !== 'check'; moves++) {
    if (sitting.view.step === 'insurance') sitting.insure(false);
    if (sitting.view.step === 'play') sitting.play('stand');
    stage.playback.advance(60_000);
  }
  // It comes after this very hand now.
  expect(sitting.view.step).toBe('check');
  // It's the same table whatever help is picked, and another one with other rules.
  expect(isSameTable(again.free.choice, USUAL_TABLE)).toBe(true);
  expect(isSameTable({ ...USUAL_TABLE, others: 3 }, USUAL_TABLE)).toBe(false);
});

test('help that’s picked for a table that then doesn’t load is neither saved nor on it', () => {
  const { visit, memory, settings } = atTable(USUAL_TABLE);
  const again = new Visit(slot(memory, 'later'), structuredClone(visit.free), () => settings);
  again.setHelp({ aids: { ...USUAL_TABLE.aids, 'card values': 'gone' }, asks: 'every hand' });
  // The page is loaded again before anybody sits down. What's saved has to say what's on the table.
  const found = slot(memory, 'last').look();
  if (found.kind !== 'game') throw new Error(found.kind);
  const sitting = new Visit(slot(memory, 'last'), found.game, () => settings).sitAt(new StandIn());
  expect(found.game.choice).toEqual(USUAL_TABLE);
  expect(sitting.view.settings).toEqual(USUAL_TABLE.aids);
});

test('the player’s own rules make another table only for as long as it’s played by them', () => {
  const own = { ...USUAL_TABLE.own, dealerHitsSoft17: !USUAL_TABLE.own.dealerHitsSoft17 };
  expect(isSameTable({ ...USUAL_TABLE, own }, USUAL_TABLE)).toBe(true);
  const theirs = { ...USUAL_TABLE, rulesFrom: 'own' } as const;
  expect(isSameTable({ ...theirs, own }, theirs)).toBe(false);
  expect(isSameTable(theirs, USUAL_TABLE)).toBe(false);
});

test('Virgil goes quiet at once, and a table that’s played somewhere else hears nothing', () => {
  const { visit, sitting, open, memory } = atTable(club, { heat: false });
  expect(sitting.view.dealer!.says).toBe(TALK_IN_FREE_PLAY.hello);
  visit.follow({ heat: false, talk: false });
  expect(sitting.view.dealer).toBeNull();
  visit.follow({ heat: false, talk: true });
  expect(sitting.view.dealer).not.toBeNull();
  // From here on it belongs to another page.
  open(structuredClone(visit.free), 'another');
  const before = memory.getItem(PLACE);
  visit.follow({ heat: true, talk: false });
  expect(sitting.view.dealer).not.toBeNull();
  expect(sitting.view.heat).toBeNull();
  expect(memory.getItem(PLACE)).toBe(before);
});

test('whoever loses everything gets as many chips again as they began with, at every size of bet', () => {
  for (const smallestBet of [dollars(5), dollars(100)]) {
    const { sitting, stage } = atTable({ ...USUAL_TABLE, others: 0, smallestBet });
    const { cash } = sitting.view;
    expect(cash).toBe(100 * smallestBet);
    for (let moves = 0; moves < 2_000 && sitting.view.step !== 'broke'; moves++) {
      if (sitting.view.step === 'bet') {
        sitting.addChip(sitting.view.most);
        sitting.deal();
      } else if (sitting.view.step === 'insurance') sitting.insure(false);
      else if (sitting.view.step === 'play') sitting.play('hit');
      stage.playback.advance(60_000);
    }
    expect(sitting.view).toMatchObject({ step: 'broke', cash: 0 });
    sitting.buyIn();
    expect(sitting.view.cash).toBe(cash);
  }
});

test('what waits at a table is the money that’s there, and whether anybody still sits at it', () => {
  const { visit, sitting, stage } = atTable({ ...USUAL_TABLE, others: 0 });
  expect(waitingAt(visit.free)).toEqual({ cash: dollars(2_500), isOver: false });
  sitting.addChip(dollars(100));
  expect(waitingAt(visit.free)).toEqual({ cash: dollars(2_500), isOver: false });
  sitting.deal();
  const during = [waitingAt(visit.free)];
  for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
    stage.playback.advance(60_000);
    if (sitting.view.step === 'insurance') sitting.insure(false);
    if (sitting.view.step === 'play') sitting.play('stand');
    // By now the table knows how it ends, and the cards that show it are still to come.
    if (sitting.view.step === 'watch') during.push(waitingAt(visit.free));
  }
  // No amount for as long as the hand goes on: it would give away how it ends.
  expect(during.length).toBeGreaterThan(1);
  expect(during).toEqual(during.map(() => ({ cash: null, isOver: false })));
  const { cash } = sitting.view;
  expect(waitingAt(visit.free)).toEqual({ cash, isOver: false });
  sitting.pull('walk away');
  expect(waitingAt(visit.free)).toEqual({ cash, isOver: true });
  visit.getUp();
  expect(waitingAt(visit.free)).toEqual({ cash, isOver: false });
});

test('whoever comes back to a table that they had left sits down at the next one, with their chips', () => {
  const { visit, sitting, stage, memory, settings } = atTable({ ...USUAL_TABLE, others: 0 });
  sitting.addChip(dollars(100));
  sitting.deal();
  for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
    stage.playback.advance(60_000);
    if (sitting.view.step === 'insurance') sitting.insure(false);
    if (sitting.view.step === 'play') sitting.play('stand');
  }
  const { cash } = sitting.view;
  expect(cash).not.toBe(dollars(2_500));
  // Between two hands there's nothing to go on from.
  const { tables } = visit.free;
  visit.getUp();
  expect(visit.free.tables).toBe(tables);
  sitting.pull('walk away');
  // The page is closed there, and somebody else comes in with what was kept.
  const found = slot(memory, 'later').look();
  if (found.kind !== 'game') throw new Error(found.kind);
  const back = new Visit(slot(memory, 'later'), found.game, () => settings);
  back.getUp();
  expect(back.free.tables).toBe(tables + 1);
  const next = back.sitAt(new StandIn());
  expect(next.view).toMatchObject({ step: 'bet', cash, over: null });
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

test('the pit boss at the next table remembers a part of what he saw, and not all of it', () => {
  const { visit, sitting, stage } = atTable({ ...USUAL_TABLE, others: 0 });
  // The smallest bet and then twenty times that, again and again, until he has seen enough of it.
  for (let hand = 0; hand < 40 && sitting.saved.heat.suspicion < 20; hand++) {
    sitting.addChip(dollars(hand % 2 === 0 ? 25 : 500));
    sitting.deal();
    for (let moves = 0; moves < 30 && sitting.view.step !== 'bet'; moves++) {
      if (sitting.view.step === 'insurance') sitting.insure(false);
      else if (sitting.view.step === 'play') sitting.play('stand');
      stage.playback.advance(60_000);
    }
  }
  const { suspicion } = sitting.saved.heat;
  expect(suspicion).toBeGreaterThanOrEqual(20);
  sitting.pull('walk away');
  visit.getUp();
  const there = visit.sitAt(new StandIn()).saved.heat;
  expect(there).toMatchObject({ suspicion: Math.floor(suspicion / 2), hands: 0 });
});

test('help that was picked for one table isn’t back at the next one, once it’s been changed there', () => {
  const { visit } = atTable();
  const picked = { ...USUAL_TABLE.aids, 'running count': 'gone' } as const;
  visit.setHelp({ aids: picked, asks: 'every hand' });
  const sitting = visit.sitAt(new StandIn());
  expect(sitting.view.settings).toEqual(picked);
  // They think better of it, at the table.
  const changed = { ...USUAL_TABLE.aids, 'play advice': 'always' } as const;
  visit.setAids(changed);
  visit.setAsks('never');
  sitting.pull('walk away');
  visit.getUp();
  expect(visit.sitAt(new StandIn()).view.settings).toEqual(changed);
  expect(visit.free.choice).toEqual({ ...USUAL_TABLE, aids: changed, asks: 'never' });
});

test('an evening of Free Play doesn’t change a letter of the Story, in the middle of a hand too', () => {
  const player = new Player({}, 7, 9);
  player.playToTable('play');
  const { memory } = player;
  const before = [...memory.texts];
  expect(before.map(([place]) => place)).toEqual(['the-long-count.game']);
  const how = { leaves: 0.1, peeks: 0.5, changes: 0.1, walks: 0.05 };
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
