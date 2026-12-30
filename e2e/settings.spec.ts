import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import {
  button,
  cards,
  hurry,
  isPhone,
  isWebKit,
  press,
  resizeTo,
  watchForProblems,
} from './at-a-table.ts';
import { difference } from './pictures.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const GAME = 'the-long-count.game';
const SETTINGS = 'the-long-count.settings';

const group = (page: Page, name: string) => page.getByRole('radiogroup', { name, exact: true });
const chosen = (page: Page, name: string) => group(page, name).locator('label:has(input:checked)');
const dialog = (page: Page) => page.getByRole('dialog');

async function open(page: Page, address: string): Promise<string[]> {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

/** Changes some of the settings behind the button that's on this page, or looks at them. */
async function settings(page: Page, choices: Record<string, string> = {}): Promise<string[]> {
  await press(page, button(page, 'Settings'));
  await expect(dialog(page)).toBeVisible();
  for (const [name, choice] of Object.entries(choices)) {
    await group(page, name).getByLabel(choice, { exact: true }).check();
  }
  const names = ['Pit boss', 'Virgil', 'Reduce motion'];
  const all: string[] = [];
  for (const name of names) all.push(await chosen(page, name).last().innerText());
  await press(page, button(page, 'Done'));
  await expect(dialog(page)).toHaveCount(0);
  return all;
}

test('a setting is the same everywhere: at the title, in Free Play, at every table and in another tab', async ({
  page,
  context,
}, info) => {
  const problems = await open(page, '');
  await press(page, button(page, 'Settings'));
  await screenshot(page, info, 'settings-title');
  await press(page, button(page, 'Done'));
  expect(await settings(page)).toEqual(['Watching', 'Talks', 'Like my device']);

  // Set at the title, and there in Free Play and at its table.
  const first = { 'Pit boss': 'Off', Virgil: 'Quiet', 'Reduce motion': 'On' };
  expect(await settings(page, { ...first, 'Dealing speed': 'Brisk' })).toEqual([
    'Off',
    'Quiet',
    'On',
  ]);
  await expect(page.getByRole('main')).toHaveAttribute('data-motion', 'reduced');
  await press(page, button(page, 'Free Play'));
  await expect(chosen(page, 'Pit boss')).toHaveText('Off');
  await expect(chosen(page, 'Dealing speed')).toHaveText('Brisk');
  expect(await settings(page)).toEqual(['Off', 'Quiet', 'On']);
  await goOn(page, 'Sit down');
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'brisk');
  await expect(page.locator('.game')).toHaveClass(/game-still/);
  await expect(page.locator('.pit')).toHaveCount(0);

  // Set at that table while a level is open in another tab, and there at once.
  const level = await context.newPage();
  await open(level, '?story=7&straight');
  await expect(level.locator('.screen-still')).toBeVisible();
  await goOn(level, 'Sit down');
  await expect(button(level, 'Deal')).toBeVisible();
  await expect(level.locator('.pit')).toHaveCount(0);
  const second = { 'Pit boss': 'Watching', Virgil: 'Talks', 'Reduce motion': 'Off' };
  await settings(page, { ...second, 'Dealing speed': 'Slow' });
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'slow');
  await expect(page.locator('.pit')).toHaveCount(1);
  await expect(level.locator('.pit')).toHaveCount(1);
  await expect(level.locator('.game')).not.toHaveClass(/game-still/);
  // The dealing speed of a level is its own.
  await expect(level.locator('.game')).toHaveAttribute('data-pace', 'medium');
  await press(level, button(level, 'Settings'));
  await expect(dialog(level)).toContainText('Dealing speed: Medium');
  await expect(group(level, 'Dealing speed')).toHaveCount(0);
  await press(level, button(level, 'Done'));

  // Set at the level, and there in Free Play, which has been closed since.
  await settings(level, first);
  await page.goto('about:blank');
  await page.goto('?free-play');
  await expect(chosen(page, 'Pit boss')).toHaveText('Off');
  await expect(chosen(page, 'Dealing speed')).toHaveText('Slow');
  expect(await settings(page)).toEqual(['Off', 'Quiet', 'On']);
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(page.locator('.pit')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('reduce motion in the settings counts for more than the computer, and then no card flies', async ({
  page,
}) => {
  // The page gets a clock that this test moves on by hand, so that a slow computer can't miss the
  // moment when the card is in the air.
  await page.clock.install();
  const { width, height } = page.viewportSize()!;
  // The oilcloth between the deck and the hand. Only a card that flies crosses it.
  const clip = { x: width * 0.42, y: height * 0.27, width: width * 0.26, height: height * 0.17 };
  const flown = async (choice: 'On' | 'Off') => {
    // The computer wants the opposite.
    await page.emulateMedia({ reducedMotion: choice === 'On' ? 'no-preference' : 'reduce' });
    await page.goto('');
    await settings(page, { 'Reduce motion': choice });
    await page.evaluate(() => localStorage.removeItem('the-long-count.trial'));
    await page.goto('?story=1&straight&seed=3');
    // Once it has the focus, it has begun to wait until a press on it can be meant.
    await expect(button(page, 'Sit down')).toBeFocused();
    await page.clock.runFor(1_000);
    await press(page, button(page, 'Sit down'));
    await press(page, page.locator('.key-chip').first());
    await press(page, button(page, 'Deal'));
    // The first card waits for a tap.
    await expect(button(page, 'Next')).toBeVisible();
    await expect(cards(page).filter({ hasText: 'Seat 3' })).toContainText('bet 2');
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 20_000);
    const before = await page.screenshot({ clip });
    await page.mouse.click(width / 2, height / 2);
    await page.clock.runFor(100);
    const halfway = await page.screenshot({ clip });
    await page.clock.runFor(2_000);
    await expect(cards(page).filter({ hasText: 'Seat 3' })).toContainText(' of ');
    await page.clock.resume();
    return difference(page, before, halfway);
  };
  expect(await flown('Off')).toBeGreaterThan(0.05);
  expect(await flown('On')).toBe(0);
});

test('Virgil can be told to be quiet, and the hand he was dealing is the same hand', async ({
  page,
}) => {
  await open(page, '?story=3&straight&pace=full&shoe=10 10 6 7 2 9');
  await goOn(page, 'Sit down');
  const virgil = page.locator('.dealer-words');
  await expect(virgil).toContainText('I talk. It’s a condition.');
  await press(page, button(page, 'Add $5'));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  await settings(page, { Virgil: 'Quiet' });
  await expect(page.locator('.pit')).toHaveCount(0);
  await expect(virgil).toHaveCount(0);
  const hand = await cards(page).allInnerTexts();
  await page.goto('about:blank');
  await page.goto('?story=3&straight&pace=full&shoe=10 10 6 7 2 9');
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  expect(await cards(page).allInnerTexts()).toEqual(hand);
  await expect(virgil).toHaveCount(0);
  await settings(page, { Virgil: 'Talks' });
  await expect(page.locator('.dealer-words')).toHaveText('Virgil');
});

test('somebody who had switched the pit boss off in an older game doesn’t have to do it again', async ({
  page,
}) => {
  const saved = readFileSync('src/ui/levels/testing/saves/version-2-in-a-hand.txt', 'utf8');
  /** As that version of the page would have kept it, with the pit boss switched off. */
  await page.goto('?scene');
  await page.evaluate(
    async ([place, text]) => {
      const [first, body] = text!.split('\n') as [string, string];
      const [name, version, by] = first.split(' ') as [string, string, string];
      const off = body.replace('"settings":{"heat":true}', '"settings":{"heat":false}');
      const all = [version, by, off].join(' ');
      let sum = 0x811c9dc5;
      for (let at = 0; at < all.length; at++) {
        sum = Math.imul(sum ^ all.charCodeAt(at), 0x01000193);
      }
      const check = `${(sum >>> 0).toString(36)}l${all.length}`;
      localStorage.setItem(place!, `${name} ${version} ${by} ${check}\n${off}`);
      await Promise.resolve();
    },
    [GAME, saved],
  );
  await open(page, '?finished=10');
  await press(page, button(page, /^Carry on/));
  await expect(page.locator('.cash')).toBeVisible();
  await expect(page.locator('.pit')).toHaveCount(0);
  expect(JSON.parse((await page.evaluate((key) => localStorage.getItem(key), SETTINGS))!)).toEqual({
    version: 1,
    heat: false,
  });
  // From here on it's the settings that count, and not what the game once said.
  await settings(page, { 'Pit boss': 'Watching' });
  await expect(page.locator('.pit')).toHaveCount(1);
  await page.reload();
  await press(page, button(page, /^Carry on/));
  await expect(page.locator('.cash')).toBeVisible();
  await expect(page.locator('.pit')).toHaveCount(1);
});

test('settings that can’t be kept go for as long as the page is open, and it says so', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('There’s no room.', 'QuotaExceededError');
    };
  });
  await open(page, '');
  await press(page, button(page, 'Settings'));
  const note = page.locator('.settings-not-kept');
  await expect(group(page, 'Pit boss')).toBeVisible();
  await expect(note).toHaveCount(0);
  await group(page, 'Pit boss').getByLabel('Off').check();
  await expect(note).toHaveText(/^This browser doesn’t keep your settings\./);
  await press(page, button(page, 'Done'));
  await press(page, button(page, 'Free Play'));
  await expect(chosen(page, 'Pit boss')).toHaveText('Off');
});

/**
 * Which part of the settings can be seen between the top bar and the bottom one, once it's still.
 * A browser says that it has scrolled when it next draws, and a slow one can take a while over that.
 * Until then the button is still there, and a press on it at the very end would do nothing.
 */
const inSight = (page: Page) =>
  dialog(page).evaluate(async (all) => {
    const drawn = () => new Promise((then) => requestAnimationFrame(then));
    let at = NaN;
    while (all.scrollTop !== at) {
      at = all.scrollTop;
      await drawn();
      await drawn();
      await new Promise((then) => setTimeout(then, 100));
    }
    const edge = (name: string) => all.querySelector(name)?.getBoundingClientRect();
    const end = edge('.settings-more')?.top ?? all.getBoundingClientRect().bottom;
    return { from: at + edge('header')!.bottom, to: at + end };
  });

/** Whether the keyboard is somewhere in the settings, and nothing covers that. */
const focusIsSeen = (page: Page) =>
  dialog(page).evaluate((all) => {
    const at = document.activeElement!;
    const { left, top, width, height } = at.getBoundingClientRect();
    const there = document.elementFromPoint(left + width / 2, top + height / 2);
    const isSeen = at.contains(there) || at.closest('label')?.contains(there);
    return all !== at && all.contains(at) && Boolean(isSeen);
  });

test('everything in the settings can be reached wherever they’re opened, and what’s below is named', async ({
  page,
}) => {
  const windows = isPhone(page)
    ? [
        { width: 844, height: 390 },
        { width: 667, height: 375 },
        { width: 568, height: 320 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1366, height: 650 },
        { width: 1024, height: 540 },
      ];
  await open(page, '?free-play&seed=3');
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
  for (const window of windows) {
    await resizeTo(page, window);
    const where = `${window.width} by ${window.height}`;
    await press(page, button(page, 'Settings'));
    await expect(dialog(page), where).toBeVisible();
    const more = page.getByRole('button', { name: /^More below/ });
    if (window.height < 520) {
      await expect(more, where).toHaveText('More below: your results, help, settings and sound');
    }
    // Each press goes on until there's nothing left to name, and nothing goes by unseen. The keyboard
    // keeps its place, on something that can be seen.
    let seen = await inSight(page);
    for (let presses = 1; await more.isVisible(); presses++) {
      if (isPhone(page)) await more.tap();
      else await more.press('Enter');
      const now = await inSight(page);
      const press = `${where}, press ${presses}`;
      expect(now.from, press).toBeGreaterThan(seen.from + 9);
      expect(now.from, press).toBeLessThan(seen.to);
      // A finger gives nothing the focus in Safari, and somebody who taps isn't looking for it.
      const isKeyboard = !(isPhone(page) && isWebKit(page));
      if (isKeyboard) expect([press, await focusIsSeen(page)]).toEqual([press, true]);
      seen = now;
    }
    await expect(more, where).toHaveCount(0);
    for (const one of await dialog(page).locator('input, a, button').all()) {
      if (!(await one.isVisible())) continue;
      await one.focus();
      await expect
        .poll(
          () =>
            one.evaluate((what) => {
              const { left, top, width, height } = what.getBoundingClientRect();
              const there = document.elementFromPoint(left + width / 2, top + height / 2);
              return what.contains(there) || Boolean(what.closest('label')?.contains(there));
            }),
          `${where}: ${await one.evaluate((what) => what.closest('label, button, a')?.textContent)}`,
        )
        .toBe(true);
    }
    await press(page, button(page, 'Done'));
  }
});
