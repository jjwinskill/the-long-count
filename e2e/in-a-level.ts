import { expect, type Page } from '@playwright/test';
import { bestBet } from '../src/counting/bets.ts';
import { bestPlay, shouldInsure } from '../src/counting/strategy.ts';
import { cardsLeft, decksLeft, trueCount } from '../src/counting/true-count.ts';
import type { Table } from '../src/engine/table.ts';
import type { Question } from '../src/progress/count-check.ts';
import { findLevel } from '../src/progress/levels.ts';
import { levelOf } from '../src/progress/story.ts';
import { answerText } from '../src/ui/game/wording.ts';
import type { Game, TableSettings } from '../src/ui/levels/playthrough.ts';
import { Player, type Robot } from '../src/ui/levels/testing/robot.ts';
import { button, hurry, isPhone, press, watchForProblems } from './at-a-table.ts';

/** What the browser tests that play whole levels share. */

export const GAME = 'the-long-count.game';
export const TRIAL = 'the-long-count.trial';
export const cash = (page: Page) => page.locator('.cash');

export async function open(page: Page, address: string, faster = 5): Promise<string[]> {
  await page.addInitScript(hurry, faster);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

/** Carries on with a game that a robot has played this far. */
export async function openAt(
  page: Page,
  player: Player,
  address: string,
  faster?: number,
): Promise<string[]> {
  await page.addInitScript(
    ({ key, saved }) => {
      // Only the first time. After that the page's own saves count.
      if (sessionStorage.getItem('begun')) return;
      sessionStorage.setItem('begun', 'yes');
      localStorage.setItem(key, saved);
    },
    { key: TRIAL, saved: player.memory.getItem(GAME)! },
  );
  return open(page, address, faster);
}

export function playedTo(
  robot: Robot,
  level: number,
  until: (player: Player) => void,
  seed = 5,
  settings?: () => TableSettings,
): Player {
  const player = new Player(robot, level, seed, settings);
  until(player);
  return player;
}

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
export async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

export const saved = (page: Page, key: string) =>
  page.evaluate((key) => localStorage.getItem(key)!, key);
export const storyIn = (text: string) => JSON.parse(text.split('\n')[1]!) as Game;

/** A robot plays on from here in the player's own game, and hands it back shortly before the end. */
export async function robotPlaysOn(page: Page, address: string, name: string): Promise<void> {
  const player = new Player({}, 1, 1);
  player.load(await saved(page, GAME));
  // One hand short of enough, so that what's left is to play up to the shuffle.
  const { hands } = levelOf(player.story).length;
  player.playUntil(() => player.story.card.hands >= hands - 1 && player.isAt('bet'));
  await page.goto('about:blank');
  await page.goto('?table');
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [GAME, player.memory.getItem(GAME)!],
  );
  await page.goto(address);
  await press(page, button(page, `Carry on, ${name}`));
  await expect(cash(page)).toBeVisible();
}

/** Plays every hand from here right, up to the end of the level. */
export async function playOut(page: Page, level: number): Promise<void> {
  const { betTable, smallestBet, money, playsBy } = findLevel(level);
  /** What the count is, where it decides on plays too. */
  const countIn = ({ running, cardsLeft }: { running: number; cardsLeft: number }) =>
    playsBy === 'chart' ? null : trueCount(running, cardsLeft);
  const chip = money === 'matchsticks' ? /^Add 1 / : `Add $${smallestBet / 100}`;
  for (let moves = 0; moves < 1_000; moves++) {
    // All in one look, because anything can have gone by the time of the next one.
    const { step, text } = await page.evaluate((key) => {
      const has = (what: string) => document.querySelector(what) !== null;
      const step = () => {
        if (has('.leaving')) return 'over';
        if (has('.verdict p')) return 'verdict';
        if (has('.check')) return 'check';
        if (has('.key-hit[aria-disabled="false"]')) return 'play';
        if (has('.key-decline')) return 'insurance';
        return has('.key-chip') ? 'bet' : 'watch';
      };
      return { step: step(), text: localStorage.getItem(key)! };
    }, GAME);
    const { table, count, check } = storyIn(text).seat?.sitting ?? {};
    const click = (name: string | RegExp) =>
      button(page, name)
        .first()
        .click({ timeout: 1_000 })
        .catch(() => {});
    switch (step) {
      case 'over':
        await goOn(page, 'See how you did');
        return;
      case 'bet': {
        const wanted = level < 5 ? smallestBet : bestBet(table!, 2, count!.running, betTable);
        const bet = table!.seats[2]!.hands[0]?.bet ?? 0;
        if (bet < wanted) await click(chip);
        else await click('Deal');
        break;
      }
      case 'insurance':
        await click(shouldInsure(table!, countIn(count!)) ? /^Insure/ : 'No insurance');
        break;
      case 'play': {
        const names = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' };
        await click(names[bestPlay(table!, countIn(count!))]);
        break;
      }
      case 'check': {
        const question = check?.question ?? 'running count';
        await answer(page, rightCount(table!, count!.running, question), question);
        break;
      }
      case 'verdict':
        await click(/^(Next hand|Show them all)$/);
        break;
      default:
        await page.waitForTimeout(40);
    }
  }
  throw new Error('This level has no end.');
}

/** What's right for whichever count is asked for. */
function rightCount(table: Table, running: number, question: Question): number {
  const { inShoe } = cardsLeft(table);
  if (question === 'decks left') return decksLeft(inShoe);
  return question === 'true count' ? trueCount(running, inShoe) : running;
}

/** Gives the count that's asked for between two hands. */
export async function answer(
  page: Page,
  count: number,
  question: Question = 'running count',
): Promise<void> {
  if (!isPhone(page)) await page.getByRole('textbox').fill(String(count));
  else {
    const strip = page.getByRole('slider');
    await strip.focus();
    const step = question === 'decks left' ? 0.5 : 1;
    for (let steps = 0; steps < Math.abs(count) / step; steps++) {
      await page.keyboard.press(count > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    const text = answerText(question, count);
    await expect(strip)
      .toHaveAttribute('aria-valuetext', text)
      .catch(() => {});
  }
  await button(page, /^That’s it/).click();
}
