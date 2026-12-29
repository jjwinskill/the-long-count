import { expect, test } from 'vitest';
import { betForCount, type BetTable } from '../../src/counting/bets.ts';
import { chanceOfGoingBroke } from '../../src/progress/going-broke.ts';
import { findLevel, MONEY_LEVELS } from '../../src/progress/levels.ts';
import { isBroke } from './game.ts';
import { always, taughtBy, waitFor } from './player.ts';
import { playTries, sayChances } from './tasks.ts';

const SEED = 1964;

/** How often it happens when it's all played out, in percent. */
function playedOut(number: number, bets: BetTable, tries = 3_000): number {
  const level = findLevel(number);
  const { cash } = playTries({
    setting: level,
    skill: { ...taughtBy(number), bets },
    cash: level.minimumCash,
    mostRounds: level.length.hands,
    tries,
    seed: SEED,
  });
  return (100 * cash.filter((end) => isBroke(end, level)).length) / tries;
}

/** What the report card says about somebody who has met every count, in percent. */
function onTheCard(number: number, bets: BetTable): number {
  const level = findLevel(number);
  const staked = [0, 1, 2, 3, 4, 5, 6].map((count) => ({
    count,
    bet: betForCount(bets, count, 1),
  }));
  return 100 * chanceOfGoingBroke(level, staked, level.minimumCash);
}

test('the report card’s chance of going broke is what happens in the simulator, within 3 points', () => {
  const cases: [number, BetTable][] = [
    [3, always(4)],
    [3, always(8)],
    [3, always(16)],
    [4, always(16)],
    [6, always(8)],
    [6, always(16)],
    [6, waitFor(2, 20)],
    [6, waitFor(2, 60)],
    [7, waitFor(2, 60)],
    [9, waitFor(2, 60)],
  ];
  const compared = cases.map(([level, bets]) => ({
    played: playedOut(level, bets),
    said: onTheCard(level, bets),
  }));
  // Chance alone can put 3,000 tries almost 2 points off. The full study is on the results page.
  expect(Math.max(...compared.map(({ played, said }) => Math.abs(played - said)))).toBeLessThan(3);
  // They aren't all alike, so agreeing on them means something.
  expect(Math.min(...compared.map(({ said }) => said))).toBeLessThan(8);
  expect(Math.max(...compared.map(({ said }) => said))).toBeGreaterThan(68);
});

test('somebody who bets as they’re taught hardly ever goes broke, and the card says so too', () => {
  const chances = MONEY_LEVELS.map(({ level }) => {
    const { bets } = taughtBy(level);
    return [onTheCard(level, bets), playedOut(level, bets, 1_000)];
  });
  expect(Math.max(...chances.flat())).toBeLessThan(0.7);
});

test('one evening’s card is close to it too, whatever counts came up', () => {
  const skill = { ...taughtBy(6), bets: waitFor(2, 20) };
  const said = sayChances({ level: 6, skill, tries: 30, seed: SEED }).map((one) => 100 * one);
  const played = playedOut(6, skill.bets);
  expect(Math.max(...said.map((one) => Math.abs(one - played)))).toBeLessThan(9);
});
