import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { RENO } from '../src/engine/rules.ts';
import { LEVERS } from '../src/heat/heat.ts';
import { DESKTOP, fit, PHONE } from '../src/table/layout.ts';
import { placePile } from '../src/table/tray.ts';
import { CHATTER, LEVER_NAMES } from '../src/ui/game/pit-words.ts';
import { comingAfter, meantimeAfter } from '../src/ui/levels/words.ts';
import { button, isPhone, press, resizeTo } from './at-a-table.ts';
import {
  cash,
  GAME,
  goOn,
  open,
  openAt,
  playedTo,
  playOut,
  robotPlaysOn,
  saved,
  storyIn,
} from './in-a-level.ts';
import { giveLever, LESSONS, through, title, words } from './in-a-lesson.ts';
import { line, readScene } from './in-a-scene.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const SETTINGS = 'the-long-count.settings';
/** The lessons before each level, in their order. `reno.test.ts` holds it to what the game has. */
const LESSONS_BEFORE = {
  7: ['the-tray', 'half-decks', 'gus', 'sit-or-walk'],
  8: ['insurance-now', 'sixteen-fifteen', 'twelve', 'by-heart'],
} as const;

/** Opens a browser with this in it, but only the first time. */
async function openWith(page: Page, kept: Record<string, string>, address: string) {
  await page.addInitScript((kept) => {
    // Between two addresses there's an empty page, which has no storage.
    if (!location.protocol.startsWith('http') || sessionStorage.getItem('begun')) return;
    sessionStorage.setItem('begun', 'yes');
    for (const [key, text] of Object.entries(kept)) localStorage.setItem(key, text);
  }, kept);
  return open(page, address, 12);
}

/** All the lessons before a level, one after another. */
async function takeAll(page: Page, names: readonly string[]): Promise<void> {
  for (const name of names) {
    const script = LESSONS.get(name)!;
    await expect(title(page)).toHaveText(script.title);
    for (const at of script.steps.keys()) await through(page, script, at);
  }
}

test('a game that waited after level 6 goes on through levels 7 and 8, and then there’s only Las Vegas', async ({
  page,
}, info) => {
  test.slow();
  const address = '?pace=full&motion=reduced';
  const kept = JSON.parse(
    readFileSync('src/ui/testing/test-version/waiting-after-level-6.json', 'utf8'),
  ) as Record<string, string>;
  const problems = await openWith(page, kept, address);
  const before = storyIn(await saved(page, GAME));
  await press(page, button(page, 'Carry on, Sam'));

  // Why she's still there, and that it's been weeks.
  await expect(line(page)).toContainText('One week, she said.');
  const stays = await readScene(page);
  expect(stays).toContain('This time I’m staying where I can see you.');
  await takeAll(page, LESSONS_BEFORE[7]);
  const now = storyIn(await saved(page, GAME));
  expect([now.level, now.cash, now.owes]).toEqual([7, before.cash, before.owes]);
  const beforeIt = page.locator('.screen-words');
  await expect(beforeIt).toContainText('New: it asks for the decks left too, early and late');
  await expect(beforeIt).toContainText('right answers from it don’t count');
  await screenshot(page, info, 'before-level-7');
  await goOn(page, 'Sit down');
  await expect(cash(page)).toBeVisible();
  await expect(page.locator('.pit-words')).toBeVisible();
  await robotPlaysOn(page, address, 'Sam');
  await playOut(page, 7);
  await expect(title(page)).toHaveText('You passed');
  await goOn(page, 'Go on');
  await goOn(page, 'On to level 8');

  await expect(line(page)).toContainText('The Fourth of July.');
  const truce = await readScene(page);
  expect(truce).toContain('not one word about St. Louis');
  await takeAll(page, LESSONS_BEFORE[8]);
  await expect(beforeIt).toContainText('New: the true count has to be exact.');
  await expect(beforeIt).toContainText('New: nobody tells you what to bet any more.');
  await screenshot(page, info, 'before-level-8');
  await goOn(page, 'Sit down');
  await expect(cash(page)).toBeVisible();
  await robotPlaysOn(page, address, 'Sam');
  await playOut(page, 8);
  await expect(title(page)).toHaveText('You passed');
  // It doesn't say what's coming.
  await expect(page.locator('.screen-title')).toContainText('The night isn’t over yet.');
  await goOn(page, 'Go on');
  const out = await readScene(page);
  expect(out).toContain('Good morning, Sam.');
  expect(out).toContain('I still say it was you, Sam.');
  await expect(title(page)).toHaveText(meantimeAfter(8).title);
  await expect(page.locator('.paid')).toHaveText(/^\+\$[\d,.]+$/);
  await goOn(page, 'Go on');
  await expect(title(page)).toHaveText(comingAfter(8).title);
  await screenshot(page, info, 'next-stop-las-vegas');
  expect(problems).toEqual([]);
});

test('with the pit boss switched off, level 7 has no word about him, and they’re still thrown out after level 8', async ({
  page,
}) => {
  const off = () => ({ heat: false, talk: true });
  const settings = { [SETTINGS]: JSON.stringify({ version: 1, heat: false }) };
  await page.addInitScript((kept) => {
    for (const [key, text] of Object.entries(kept)) {
      if (location.protocol.startsWith('http')) localStorage.setItem(key, text);
    }
  }, settings);
  // In the last lesson that's about something else.
  const player = playedTo({}, 7, (one) => one.through.finishPart(1));
  const problems = await openAt(page, player, '?story=7&motion=reduced', 12);
  await takeAll(page, ['half-decks']);
  await expect(page.locator('.screen-title')).toContainText('Level 7');
  const beforeIt = page.locator('.screen-words');
  await expect(beforeIt).toContainText('New: it asks for the decks left too');
  await expect(beforeIt).not.toContainText('leave during a shoe');
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
  for (const lever of LEVERS) await expect(button(page, LEVER_NAMES[lever])).toHaveCount(0);
  await expect(page.locator('.pit-words')).toHaveCount(0);

  // And after level 8, whatever came of it.
  const passed = playedTo({}, 8, (one) => one.playTo('report card'), 3, off);
  const other = await page.context().newPage();
  await openAt(other, passed, '?story=8&motion=reduced', 12);
  await expect(title(other)).toHaveText('You passed');
  await goOn(other, 'Go on');
  await expect(line(other)).toContainText('Past four in the morning.');
  const out = await readScene(other);
  expect(out).toContain('You look at the tray.');
  await expect(title(other)).toHaveText(meantimeAfter(8).title);
  expect(problems).toEqual([]);
});

test('each of the four ways out does in the lesson what it does at the table, and looks the same there', async ({
  page,
}, info) => {
  const pit = page.locator('.pit-words');
  const problems = await open(page, '?lesson=gus&motion=reduced', 12);
  await expect(page.locator('.pit-picture')).toHaveAttribute('data-stage', 'glancing');
  // Everything he takes up is where it is at a table, and can't be pressed before it's about that.
  for (const lever of LEVERS) {
    const one = button(page, new RegExp(`^${LEVER_NAMES[lever]}`));
    await expect(one).toHaveAttribute('aria-disabled', 'true');
  }
  await page.goto('?lesson=gus&at=3&motion=reduced');
  await expect(page.locator('.pit-picture')).toHaveAttribute('data-stage', 'on-the-phone');
  await screenshot(page, info, 'lesson-tip');
  await giveLever(page, 'tip');
  await expect(pit).toContainText('The dealer vouches for you. Gus hangs up.');
  await page.goto('?lesson=gus&at=4&motion=reduced');
  await giveLever(page, 'drink');
  await expect(pit).toHaveText(`“${CHATTER[0]}”`);
  await page.goto('?lesson=sit-or-walk&motion=reduced');
  const count = page.locator('.plate-running-count');
  await expect(count).toHaveText('Running count −4');
  await giveLever(page, 'sit out');
  // The others play, and the count goes on without a bet.
  await expect(words(page)).toContainText('those cards still count');
  await expect(count).toHaveText('Running count −5');
  const table = page.getByRole('list', { name: 'On the table' });
  await expect(table).toContainText('Seat 2');
  await expect(table).not.toContainText('Seat 3');
  await page.goto('?lesson=sit-or-walk&at=3&motion=reduced');
  await giveLever(page, 'walk away');
  await expect(words(page)).toContainText('You keep every dollar');
  await expect(pit).toHaveCount(0);
  await expect(table).not.toContainText('Dealer');
  expect(problems).toEqual([]);
});

/** One column of dots on the screen, from the top down, each as red, green and blue. */
async function columnAt(page: Page, x: number, from: number, to: number) {
  const clip = { x: Math.round(x), y: Math.floor(from), width: 1, height: Math.ceil(to - from) };
  const picture = (await page.screenshot({ clip })).toString('base64');
  return page.evaluate(async (picture) => {
    const image = new Image();
    image.src = `data:image/png;base64,${picture}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [image.width, image.height];
    const pen = canvas.getContext('2d')!;
    pen.drawImage(image, 0, 0);
    const { data } = pen.getImageData(0, 0, 1, image.height);
    return Array.from({ length: image.height }, (_, y) => [...data.slice(4 * y, 4 * y + 3)]);
  }, picture);
}

test('the pile in the tray is as high as its cards, and the marks beside it say how many decks that is', async ({
  page,
}, info) => {
  const phone = isPhone(page);
  const layout = phone ? PHONE : DESKTOP;
  await open(page, '?lesson=half-decks&at=2&motion=reduced', 12);
  const marks = page.locator('.tray-marks li');
  await expect(marks).toHaveCount(3);
  await screenshot(page, info, 'tray-marks');
  const sizes = phone
    ? [
        { width: 844, height: 390 },
        { width: 667, height: 375 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
      ];
  for (const size of sizes) {
    await resizeTo(page, size);
    const { scale, x, y } = fit(layout, size);
    const { x: middle, bottom, card } = placePile(layout.tray, RENO.decks, 0);
    const floor = y + bottom * scale;
    // Half a deck lies in there. Its white edges end where the red back of the top card begins, and
    // that's right at the lowest mark. Nothing here asks the page how high it has drawn them.
    const isRed = ([red, green]: number[]) => red! > 1.5 * green! && red! > 60;
    const highs: number[] = [];
    for (const across of [-0.3, -0.15, 0.05, 0.2, 0.3]) {
      const at = x + (middle + card * across) * scale;
      const column = await columnAt(page, at, floor - 60 * scale, floor);
      highs.push(column.length - 1 - column.findLastIndex(isRed));
    }
    // The pattern on the back has white in it too, so it's where the red comes down furthest.
    const high = Math.min(...highs);
    const half = (26 / 52) * 15.4 * ((card * scale) / 63);
    expect(Math.abs(high - half), `${size.width}: ${high} and ${half}`).toBeLessThan(2.5);
    const boxes = await marks.evaluateAll((all) =>
      all.map((one) => one.getBoundingClientRect().top + 1),
    );
    const steps = boxes.map((top) => (floor - top) / half);
    expect(steps.map((step) => Math.round(step * 10) / 10)).toEqual([1, 2, 3]);
  }
});

test('the number of the level lies on nothing, in a window of any shape', async ({ page }) => {
  const problems = await open(page, '?story=7&straight&motion=reduced&seed=1', 12);
  await goOn(page, 'Sit down');
  // Everything there is beside a table: two aids to ask for, four levers and the bets.
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(page.locator('.levers .key')).toHaveCount(4);
  const name = page.locator('.level-name');
  await expect(name).toHaveText('Level 7');
  const sizes = isPhone(page)
    ? [
        { width: 932, height: 430 },
        { width: 844, height: 390 },
        { width: 568, height: 320 },
      ]
    : [
        // Tablets held sideways, a window that's higher than it's wide, and two that are wide.
        { width: 1024, height: 768 },
        { width: 1180, height: 820 },
        { width: 1366, height: 1024 },
        { width: 768, height: 1024 },
        { width: 1280, height: 800 },
        { width: 1440, height: 700 },
      ];
  for (const size of sizes) {
    await resizeTo(page, size);
    if (isPhone(page)) {
      // A phone has no room for it next to the levers, so it's only there to be read out.
      await expect(name).toHaveCSS('width', '1px');
      continue;
    }
    const under = await name.evaluate((one) => {
      const range = document.createRange();
      range.selectNodeContents(one);
      const own = range.getBoundingClientRect();
      const others = '.key, .plate, .cash, .news, .pit, .note, .lever-note, .tray-marks';
      return [...document.querySelectorAll(others)]
        .filter((other) => {
          const { left, top, right, bottom } = other.getBoundingClientRect();
          const isApart =
            left >= own.right || right <= own.left || top >= own.bottom || bottom <= own.top;
          return !isApart;
        })
        .map((other) => `${other.className} ${other.textContent}`);
    });
    expect([size.width, size.height, ...under]).toEqual([size.width, size.height]);
    await expect(name).toBeInViewport({ ratio: 1 });
  }
  expect(problems).toEqual([]);
});

test('Lorraine’s table is her own: no kitchen matches, no oilcloth and no felt', async ({
  page,
}, info) => {
  const colors = async (address: string) => {
    await page.goto(address);
    await expect(words(page)).toBeVisible();
    await page.waitForTimeout(500);
    const [w, h] = isPhone(page) ? [844, 390] : [1440, 900];
    const column = await columnAt(page, 0.62 * w, 0.4 * h, 0.5 * h);
    const sum = [0, 1, 2].map((at) => column.reduce((all, one) => all + one[at]!, 0));
    return sum as [number, number, number];
  };
  await open(page, '?lesson=hit-or-stand&motion=reduced', 12);
  const [red, , blue] = await colors('?lesson=hit-or-stand&motion=reduced');
  // Checks of red and brown in the kitchen.
  expect(red).toBeGreaterThan(2 * blue);
  for (const lesson of ['why-divide', 'the-tray', 'insurance-now']) {
    const [hers, green, purple] = await colors(`?lesson=${lesson}&at=2&motion=reduced`);
    expect([lesson, purple > 0.75 * hers, hers > 1.05 * green]).toEqual([lesson, true, true]);
  }
  await screenshot(page, info, 'lorraines-table');
  // And Gus is met where he works.
  const [r, g] = await colors('?lesson=gus&at=2&motion=reduced');
  expect(g).toBeGreaterThan(1.5 * r);
});
