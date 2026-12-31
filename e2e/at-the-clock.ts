import { expect, type Page } from '@playwright/test';
import { hiLoValue } from '../src/counting/hi-lo.ts';
import type { Rank } from '../src/engine/card.ts';
import { answer, goOn } from './in-a-level.ts';
import { button } from './at-a-table.ts';

/** What the browser tests that count down a deck share. */

/**
 * Settles whatever is left to chance on this page, and so every deck. A `seed` in the address does
 * that too, but then it's none of the player's own best times.
 */
export async function settleChance(page: Page, seed: number): Promise<void> {
  await page.addInitScript((seed) => {
    let now = seed;
    const next = () => (now = (now * 16_807) % 2_147_483_647) / 2_147_483_647;
    Object.defineProperty(Math, 'random', { value: next });
  }, seed);
}

/**
 * The page's own clock, as `performance.now()` and every press go by it. While a test holds it, it
 * only moves when it's told to. So nobody can be late because the computer is busy.
 */
export interface HeldClock {
  hold(): void;
  tick(milliseconds: number): void;
  letGo(): void;
}
export type WithClock = Window & { heldClock: HeldClock };

/** Has to come before the page is opened. Nothing is different until somebody holds the clock. */
export async function bringTheClock(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const real = performance.now.bind(performance);
    const pressed = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')!;
    let held: number | null = null;
    let behind = 0;
    performance.now = () => held ?? real() - behind;
    Object.defineProperty(Event.prototype, 'timeStamp', {
      get(this: Event) {
        return held ?? (pressed.get!.call(this) as number) - behind;
      },
    });
    const heldClock: HeldClock = {
      hold: () => (held = performance.now()),
      tick: (milliseconds) => (held! += milliseconds),
      letGo: () => {
        behind = real() - held!;
        held = null;
      },
    };
    Object.assign(window, { heldClock });
  });
}

export const turned = (page: Page) =>
  page.locator('.deck-table').evaluate((table) => Number(table.getAttribute('data-turned')));
/** What a screen reader hears there. */
export const heardAtTheClock = (page: Page) => page.locator('.deck > [role="status"]');
export const asks = (page: Page) => page.locator('.deck-check h2');

const A_CARD = /^(\w+) of (?:clubs|spades|hearts|diamonds)\./;
const NAMES: Readonly<Record<string, Rank>> = { jack: 'J', queen: 'Q', king: 'K', ace: 'A' };

/**
 * Until the first press counts. There's nothing to turn before the cards are drawn, and right after
 * that a press may have been meant for the page before this one. `real` is in milliseconds.
 */
export async function untilItCounts(page: Page, real = 250): Promise<void> {
  // Nor while a phone is upright, and it takes the page a moment to hear that it isn't any more.
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(button(page, /^Turn the first card/)).toHaveAttribute('aria-disabled', 'false');
  await page.waitForTimeout(real);
}

/** What the card on top counts. "7 of clubs." It's all anybody gets, with eyes or without them. */
export async function topValue(page: Page): Promise<number> {
  const said = await heardAtTheClock(page).innerText();
  expect(said).toMatch(A_CARD);
  const [, rank] = A_CARD.exec(said)!;
  return hiLoValue(NAMES[rank!] ?? (rank as Rank));
}

/** Turns cards with the keyboard until the count is asked for, and counts them like anybody would. */
export async function turnOn(page: Page, count = 0): Promise<number> {
  let now = count;
  if ((await turned(page)) === 0) await untilItCounts(page);
  for (;;) {
    const before = await turned(page);
    await page.keyboard.press('Space');
    await expect.poll(() => turned(page)).toBe(before + 1);
    now += await topValue(page);
    if ((await asks(page).count()) > 0) return now;
  }
}

/** The answer to the count that's asked for. A press right after a card isn't meant for it. */
export async function give(page: Page, count: number): Promise<void> {
  await page.waitForTimeout(250);
  await answer(page, count);
}

/** A whole deck, with these mistakes at the two stops and at the end, up to how it went. */
export async function countDown(page: Page, off: readonly [number, number, number] = [0, 0, 0]) {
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
