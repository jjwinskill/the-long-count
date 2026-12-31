import { expect, type Page } from '@playwright/test';
import { hiLoValue } from '../src/counting/hi-lo.ts';
import type { Rank } from '../src/engine/card.ts';
import { answer, goOn } from './in-a-level.ts';
import { button } from './at-a-table.ts';

/** What the browser tests that count down a deck share. */

export const turned = (page: Page) =>
  page.locator('.deck-table').evaluate((table) => Number(table.getAttribute('data-turned')));
/** What a screen reader hears there. */
export const heardAtTheClock = (page: Page) => page.locator('.deck > [role="status"]');
export const asks = (page: Page) => page.locator('.deck-check h2');

const NAMES: Readonly<Record<string, Rank>> = { jack: 'J', queen: 'Q', king: 'K', ace: 'A' };

/** Turns cards with the keyboard until the count is asked for, and counts them like anybody would. */
export async function turnOn(page: Page, count = 0): Promise<number> {
  let now = count;
  // Right after the page has turned up, a press may have been meant for the one before it.
  if ((await turned(page)) === 0) await page.waitForTimeout(250);
  for (;;) {
    const before = await turned(page);
    await page.keyboard.press('Space');
    await expect.poll(() => turned(page)).toBe(before + 1);
    // "7 of clubs." It's all anybody gets, with eyes or without them.
    const said = await heardAtTheClock(page).innerText();
    const [, rank] = /^(\w+) of \w+\./.exec(said)!;
    now += hiLoValue(NAMES[rank!] ?? (rank as Rank));
    if ((await asks(page).count()) > 0) return now;
  }
}

/** The answer to the count that's asked for. A press right after a card isn't meant for it. */
export async function give(page: Page, count: number): Promise<void> {
  await page.waitForTimeout(250);
  await answer(page, count);
}

/** A whole deck, with these mistakes at the stop and at the end, up to how it went. */
export async function countDown(page: Page, off: readonly [number, number] = [0, 0]) {
  await expect(button(page, /^Turn the first card/)).toBeVisible();
  let count = 0;
  for (const mistake of off) {
    count = await turnOn(page, count);
    await give(page, count + mistake);
    if (mistake === 0) continue;
    await goOn(page, 'Show them all');
    await goOn(page, 'Go on');
  }
  await expect(page.locator('.deck-time')).toBeVisible();
}
