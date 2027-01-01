import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { FINISHED_LEVEL } from '../src/progress/levels.ts';
import { Player, type Robot } from '../src/ui/levels/testing/robot.ts';
import { button, cards, hurry, isPhone, press } from './at-a-table.ts';
import { LESSONS } from './in-a-lesson.ts';
import { line } from './in-a-scene.ts';

// What's on the page matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const GAME = 'the-long-count.game';
const FREE_PLAY = 'the-long-count.free-play';
const TABLE = 'src/ui/free-play/testing/saves/version-1-in-a-hand.txt';

/** Everything that an automated check finds on the page now, however small. */
async function problemsOn(page: Page): Promise<string[]> {
  // Whatever fades in is faint until it's there, and that's no fault of its colors.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((one) => one.effect!.getTiming().iterations !== Infinity)
        .map((one) => one.finished.catch(() => {})),
    ),
  );
  const { violations } = await new AxeBuilder({ page }).analyze();
  return violations.flatMap(({ id, impact, nodes }) =>
    nodes.map(({ html, any }) => {
      return `${impact} ${id}: ${html.slice(0, 160)} ${any[0]?.message ?? ''}`;
    }),
  );
}

/** Opens the page with this in the browser's storage, five times as fast as usual. */
async function openWith(page: Page, address: string, kept: Record<string, string> = {}) {
  await page.addInitScript(hurry, 5);
  await page.goto('?sounds');
  await page.evaluate((kept) => {
    localStorage.clear();
    for (const [key, text] of Object.entries(kept)) localStorage.setItem(key, text);
  }, kept);
  await page.goto(address);
}

function played(robot: Robot, level: number, until: (player: Player) => void): string {
  const player = new Player(robot, level, 5);
  until(player);
  return player.memory.getItem(GAME)!;
}

/** Checks one screen after another, and says at which of them something was found. */
class Checked {
  readonly #page: Page;
  readonly found: string[] = [];
  readonly looked: string[] = [];
  constructor(page: Page) {
    this.#page = page;
  }
  async look(name: string): Promise<void> {
    this.looked.push(name);
    for (const one of await problemsOn(this.#page)) this.found.push(`${name}: ${one}`);
  }
}

const settings = (page: Page) => page.getByRole('dialog');

/** Opens an address, or somebody's game, and checks it as soon as this is there. */
async function at(
  page: Page,
  checked: Checked,
  name: string,
  address: string,
  there: string,
  kept?: string,
): Promise<void> {
  await openWith(page, `${address}&motion=reduced`, kept ? { [GAME]: kept } : {});
  if (kept) await press(page, button(page, 'Carry on, Sam'));
  await expect(page.locator(there).first()).toBeVisible();
  await checked.look(name);
}

/** What an answer in a lesson is given with, once it can be. */
const toAnswerIn = (ask: string) =>
  /count$|^decks left$/.test(ask)
    ? '.moves input, .moves [role="slider"]'
    : `${ask === 'lever' ? '.levers' : '.moves'} button[aria-disabled="false"]`;

test('nothing keeps anybody out of the pages around the game', async ({ page }) => {
  const checked = new Checked(page);
  const waiting = played({}, FINISHED_LEVEL, (player) => {
    player.playTo('report card');
    player.through.goOn();
    player.through.goOn();
  });

  await openWith(page, '?motion=reduced');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await checked.look('the title');
  await press(page, button(page, 'Settings'));
  await expect(settings(page)).toBeVisible();
  await checked.look('the settings');
  await press(page, button(page, 'Done'));
  await press(page, button(page, 'Pull up a chair'));
  await expect(page.getByRole('textbox')).toBeVisible();
  await checked.look('the name');
  await page.getByRole('textbox').fill('Sam');
  await press(page, button(page, 'That’s me'));
  await expect(line(page)).toBeVisible();
  await checked.look('a scene');

  await openWith(page, '?scene=opening&at=2.4&motion=reduced');
  await expect(page.locator('.scene-replies')).toBeVisible();
  await checked.look('a reply');
  await openWith(page, '?about&motion=reduced');
  await expect(page.locator('.about')).toBeVisible();
  await checked.look('about the game');
  await openWith(page, '?sounds');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await checked.look('every sound');

  await openWith(page, '?motion=reduced', { [GAME]: waiting });
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  await checked.look('the title with a game');
  await press(page, button(page, 'Lessons'));
  await expect(button(page, 'Hit or stand')).toBeVisible();
  await checked.look('the list of lessons');
  await openWith(page, '?motion=reduced', { [GAME]: waiting });
  await press(page, button(page, 'Start over'));
  await expect(button(page, 'Keep my game')).toBeVisible();
  await checked.look('starting over');
  await page.waitForTimeout(150);
  await press(page, button(page, 'Keep my game'));
  await press(page, button(page, 'Carry on, Sam'));
  await expect(page.locator('.screen-title')).toContainText('To be continued');
  await checked.look('what’s next');

  expect(checked.found).toEqual([]);
  expect(checked.looked.length).toBe(11);
});

test('nothing keeps anybody out of a lesson', async ({ page }) => {
  const checked = new Checked(page);
  await at(page, checked, 'the skip test', '?lesson=skip-test', '.lesson-says');
  // One step for everything that can be asked in a lesson, and one that asks nothing.
  const asks = new Map<string, string>();
  for (const [name, { steps }] of LESSONS) {
    for (const [index, { ask = 'nothing' }] of steps.entries()) {
      if (!asks.has(ask)) asks.set(ask, `?lesson=${name}&at=${index + 1}`);
    }
  }
  expect(asks.size).toBe(9);
  for (const [ask, address] of asks) {
    await at(page, checked, `a lesson that asks for ${ask}`, address, toAnswerIn(ask));
  }
  // Decks with something written on them, which no step that asks for anything has.
  await at(page, checked, 'a share of the count', '?lesson=why-divide&at=2', '.lesson-deck b');
  // And what's beside the table in the lessons of levels 7 and 8.
  await at(page, checked, 'marks beside the tray', '?lesson=the-tray', '.tray-marks li');
  await at(page, checked, 'the five plays', '?lesson=by-heart&at=2', '.lesson-score');
  expect(checked.found).toEqual([]);
  expect(checked.looked.length).toBe(13);
});

test('nothing keeps anybody out of a level', async ({ page }) => {
  const checked = new Checked(page);
  await at(
    page,
    checked,
    'the rule card',
    '?',
    '.house-rule',
    played({}, 3, (player) => player.through.finishPart(2)),
  );
  await at(page, checked, 'before a level', '?story=5&straight', '.screen-words');
  await at(
    page,
    checked,
    'between two hands',
    '?',
    '.key-deal',
    played({}, 5, (player) => player.playToTable('bet')),
  );
  await press(page, button(page, 'Settings'));
  await expect(settings(page)).toBeVisible();
  await checked.look('the settings at a level');
  await press(page, button(page, 'Done'));
  await at(
    page,
    checked,
    'a hand',
    '?',
    '.key-hit',
    played({}, 5, (player) => player.playToTable('play')),
  );
  await at(
    page,
    checked,
    'the count',
    '?',
    '.check',
    played({}, 5, (player) => player.playToTable('check')),
  );
  if (!isPhone(page)) await page.getByRole('textbox').fill('19');
  else for (let step = 0; step < 9; step++) await button(page, 'Higher').tap();
  await press(page, button(page, /^That’s it/));
  await expect(page.locator('.verdict p')).toBeVisible();
  await checked.look('the cards again');
  await at(
    page,
    checked,
    'going broke',
    '?',
    '.broke-scene .scene-line',
    played({ allIn: true }, 3, (player) => player.playToTable('broke')),
  );
  await at(
    page,
    checked,
    'a passed level',
    '?',
    '.grades',
    played({}, 5, (player) => player.playTo('report card')),
  );
  await at(
    page,
    checked,
    'a failed level',
    '?',
    '.grades .short',
    played({ always: 3 }, 4, (player) => player.playTo('report card')),
  );
  await at(
    page,
    checked,
    'what the week brought',
    '?',
    '.paid',
    played({}, 4, (player) => player.playTo('montage')),
  );
  expect(checked.found).toEqual([]);
  expect(checked.looked.length).toBe(11);
});

test('nothing keeps anybody out of Free Play', async ({ page }) => {
  const checked = new Checked(page);
  await openWith(page, '?free-play&motion=reduced&seed=5');
  await expect(button(page, 'Sit down')).toBeVisible();
  await checked.look('picking a table');
  if (isPhone(page)) {
    for (const group of ['Rules', 'Help']) {
      await page.getByRole('tab', { name: group }).tap();
      await checked.look(`picking the ${group.toLowerCase()}`);
    }
  }
  await page.waitForTimeout(150);
  await press(page, button(page, 'Sit down'));
  await expect(button(page, 'Deal')).toBeVisible();
  await checked.look('the table');
  await press(page, button(page, 'Settings'));
  await expect(settings(page)).toBeVisible();
  await checked.look('the settings there');
  await press(page, button(page, 'Done'));
  await press(page, button(page, /^Walk away/));
  await expect(page.locator('.leaving')).toBeVisible();
  await checked.look('after walking away');

  await openWith(page, '?free-play&motion=reduced&pace=full', {
    [FREE_PLAY]: readFileSync(TABLE, 'utf8'),
  });
  await expect(button(page, 'Your results')).toBeVisible();
  await press(page, button(page, 'Your results'));
  await expect(button(page, 'Done')).toBeVisible();
  await checked.look('the results');
  await page.waitForTimeout(150);
  await press(page, button(page, 'Done'));
  await expect(button(page, 'Back to my table')).toBeVisible();
  await checked.look('coming back to a table');
  await page.waitForTimeout(150);
  await press(page, button(page, 'Back to my table'));
  await expect(cards(page).first()).toBeVisible();
  await checked.look('a hand with the pit boss there');
  expect(checked.found).toEqual([]);
  expect(checked.looked.length).toBe(isPhone(page) ? 9 : 7);
});
