import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS } from '../../engine/rules.ts';
import { seededRandom } from '../../engine/shuffle.ts';
import { TALK } from './dealer-words.ts';
import { dealt, EVERY_HAND } from './testing/sit-down.ts';
import { SHOES, visitWith, type ShoeName } from './testing/same-but-for-the-count.ts';
import { seededShoes } from './testing/seeded-shoes.ts';
import type { SittingOptions } from './sitting.ts';

const VIRGIL = TALK[4]!;

/** A seat at the club, with a dealer who talks unless it's said otherwise. */
const atTheClub = (change: Partial<SittingOptions> = {}, seed = 1, talks = true) =>
  dealt('', {
    rules: HOT_SPRINGS,
    smallestBet: dollars(5),
    cash: dollars(5_000),
    others: 2,
    ...(talks && { dealer: VIRGIL }),
    chatter: seededRandom(seed),
    shuffle: seededShoes(seed),
    ...change,
  });

/** Plays so many hands and stands on everything. What was said in each, and at each shuffle. */
function play(hands: number, change: Partial<SittingOptions> = {}, answer = 0) {
  const table = atTheClub(change);
  const { sitting, stage, settle } = table;
  const inHands: (string | null)[] = [];
  const atShuffles: (string | null)[] = [];
  const heard: string[] = [sitting.view.says.words];
  sitting.subscribe(() => heard.push(sitting.view.says.words));
  stage.listen({
    shown: ({ type }) => {
      if (type === 'round-started') inHands.push(sitting.view.dealer!.says);
      if (type === 'shuffled') atShuffles.push(sitting.view.dealer!.says);
    },
  });
  const hello = sitting.view.dealer?.says;
  settle();
  for (let hand = 0; hand < hands; hand++) {
    sitting.addChip(dollars(5));
    sitting.deal();
    for (let moves = 0; moves < 30 && sitting.view.step !== 'bet'; moves++) {
      settle();
      if (sitting.view.step === 'insurance') sitting.insure(false);
      else if (sitting.view.step === 'play') sitting.play('stand');
      else if (sitting.view.check?.verdict) sitting.carryOn();
      else if (sitting.view.check) sitting.answer(answer);
    }
  }
  return { ...table, hello, inHands, atShuffles, heard };
}

describe('a dealer who talks', () => {
  test('says hello, then something in about half of the hands, and nothing twice too soon', () => {
    const { hello, inHands, atShuffles } = play(200);
    expect(hello).toBe(VIRGIL.hello);
    expect(inHands).toHaveLength(200);
    const said = inHands.filter((line) => line !== null);
    expect(said.length / 200).toBeGreaterThan(0.45);
    expect(said.length / 200).toBeLessThan(0.75);
    // Every line has had its turn before the first one comes back.
    const { length } = VIRGIL.lines;
    for (const from of [0, length, 2 * length]) {
      expect(new Set(said.slice(from, from + length))).toEqual(new Set(VIRGIL.lines));
    }
    expect(atShuffles.length).toBeGreaterThan(20);
    expect(new Set(atShuffles)).toEqual(new Set(VIRGIL.shuffling));
  });

  test('says the same whatever the count is, and whatever the cards are', () => {
    const quiet = { heat: false, dealer: VIRGIL };
    const visits = (seed: number) =>
      (Object.keys(SHOES) as ShoeName[]).map((name) => visitWith(name, seed, 'elsewhere', quiet));
    for (let seed = 1; seed <= 8; seed++) {
      const [climbing, level, falling] = visits(seed);
      expect(level!.seen).toEqual(climbing!.seen);
      expect(falling!.seen).toEqual(climbing!.seen);
      expect(climbing!.talked.length).toBeGreaterThan(5);
      // Otherwise it would prove nothing: the counts were far apart when it was said.
      expect(Math.max(...climbing!.talked)).toBeGreaterThan(20);
      expect(Math.min(...falling!.talked)).toBeLessThan(-20);
    }
  });

  test('says the same after a right count and a wrong one', () => {
    const checks = EVERY_HAND;
    const [some, others] = [0, 9].map((answer) => play(30, { checks }, answer));
    expect(some!.notes.filter(({ type }) => type === 'count-check')).toHaveLength(30);
    expect(some!.notes).not.toEqual(others!.notes);
    expect(some!.inHands).toEqual(others!.inHands);
    expect(some!.atShuffles).toEqual(others!.atShuffles);
  });

  test('has nothing to say from a count check until the next hand or shuffle, so it’s no word about the answer', () => {
    const { sitting, settle } = atTheClub({ checks: EVERY_HAND });
    let before = 0;
    for (let hand = 0; hand < 40; hand++) {
      settle();
      sitting.addChip(dollars(5));
      sitting.deal();
      for (let moves = 0; moves < 30 && !sitting.view.check; moves++) {
        settle();
        if (sitting.view.dealer!.says !== null) before += 1;
        if (sitting.view.step === 'insurance') sitting.insure(false);
        else if (sitting.view.step === 'play') sitting.play('stand');
      }
      expect(sitting.view.dealer!.says).toBeNull();
      sitting.answer(0);
      expect(sitting.view.dealer!.says).toBeNull();
      sitting.carryOn();
      // Unless it was a check before a shuffle, and that's the next thing that happens.
      if (sitting.view.step === 'bet') expect(sitting.view.dealer!.says).toBeNull();
    }
    expect(before).toBeGreaterThan(20);
  });

  test('never keeps anybody waiting: every card and every turn comes at the same moment', () => {
    const steps = (talks: boolean) => {
      const { sitting, stage } = atTheClub({}, 1, talks);
      stage.playback.advance(60_000);
      const seen: string[] = [];
      for (let hand = 0; hand < 6; hand++) {
        sitting.addChip(dollars(5));
        sitting.deal();
        for (let time = 0; time < 400; time++) {
          stage.playback.advance(50);
          seen.push(sitting.view.step);
          if (sitting.view.step === 'play') sitting.play('stand');
          if (sitting.view.step === 'insurance') sitting.insure(false);
          if (sitting.view.step === 'bet') break;
        }
      }
      return { seen, given: stage.given };
    };
    const [talks, silent] = [steps(true), steps(false)];
    expect(talks).toEqual(silent);
    expect(talks.seen.length).toBeGreaterThan(200);
  });

  test('is heard by somebody who can’t see it, once each time and after everything about the game', () => {
    const { inHands, heard, atShuffles, hello } = play(12);
    const said = [...new Set(heard)].join(' ');
    for (const line of new Set([hello, ...inHands, ...atShuffles.slice(1)])) {
      if (line) expect(said.split(`Virgil says: “${line}”`)).toHaveLength(2);
    }
    const withHim = heard.filter((words) => words.includes('Virgil says'));
    expect(withHim.length).toBeGreaterThan(10);
    expect(withHim.filter((words) => !/Virgil says: “[^”]*”$/.test(words))).toEqual([]);
  });

  test('is quiet in front of a pit boss, and isn’t there at any other table', () => {
    const watched = atTheClub({ heat: true, boss: 'dub' });
    watched.bet(5);
    expect(watched.sitting.view.dealer).toBeNull();
    expect(watched.sitting.view.says.words).not.toContain('Virgil');
    expect(dealt('').sitting.view.dealer).toBeNull();
  });
});
