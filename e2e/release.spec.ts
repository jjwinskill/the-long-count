import { expect, test, type Page } from '@playwright/test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { FINISHED_LEVEL, LAST_NIGHT } from '../src/progress/levels.ts';
import { SaveSlot } from '../src/progress/save.ts';
import { levelOf } from '../src/progress/story.ts';
import { amountText } from '../src/table/words.ts';
import { Memory, Player } from '../src/ui/levels/testing/robot.ts';
import { comingAfter, meantimeAfter } from '../src/ui/levels/words.ts';
import { button, cards, hurry, isPhone, press, watchForProblems } from './at-a-table.ts';
import { screenshot } from './screenshot.ts';

// What happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const GAME = 'the-long-count.game';

/** Every window that these pages are looked at in: the smallest phone and up, or a small desktop and up. */
const windowsFor = (page: Page) =>
  isPhone(page)
    ? [
        { width: 568, height: 320 },
        { width: 667, height: 375 },
        { width: 844, height: 390 },
      ]
    : [
        { width: 1024, height: 768 },
        { width: 1440, height: 900 },
      ];
/** What the page after the last finished level is called. */
const NEXT = comingAfter(FINISHED_LEVEL).title;
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const words = (page: Page) => page.locator('.screen-words');

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

/** Somebody who has passed the last level there is, at the moment they look at their report card. */
function passedTheLast(): Player {
  const player = new Player({}, FINISHED_LEVEL, 5);
  player.playTo('report card');
  return player;
}

async function openWith(page: Page, player: Player, address: string): Promise<string[]> {
  const saved = player.memory.getItem(GAME)!;
  await page.addInitScript(
    ([key, saved]) => {
      if (!localStorage.getItem(key!)) localStorage.setItem(key!, saved!);
    },
    [GAME, saved],
  );
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

const saved = (page: Page) => page.evaluate((key) => localStorage.getItem(key)!, GAME);
const storyIn = (text: string) =>
  JSON.parse(text.split('\n')[1]!) as { level: number; step: string; cash: number };

test('whoever plays on after the last level that’s finished comes to what’s next, and never to another table', async ({
  page,
}, info) => {
  const problems = await openWith(page, passedTheLast(), '?motion=reduced');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(title(page)).toHaveText('You passed');
  await goOn(page, 'Go on');
  // What happened that night comes first, and then the weeks after it.
  await press(page, button(page, /^Skip/));
  // It's paid first, and the button promises nothing that isn't there.
  await expect(page.locator('.paid')).toBeVisible();
  await expect(button(page, /^On to level/)).toHaveCount(0);
  // By then the next level has begun, and nobody should hear about one that isn't there.
  await page.reload();
  await press(page, button(page, 'Start over'));
  await expect(words(page)).toContainText('You’ve played all there is so far.');
  await goOn(page, 'Keep my game');
  await press(page, button(page, 'Carry on, Sam'));
  await goOn(page, 'Go on');
  await expect(title(page)).toHaveText(NEXT);
  const { cash } = storyIn(await saved(page));
  await expect(words(page)).toContainText(`You have ${amountText(cash)}`);
  await expect(words(page)).toContainText('“Carry on” on the title takes you there.');
  await screenshot(page, info, 'whats-next');

  // Nothing on the page is cut off, in any window, and both ways on are there.
  for (const size of windowsFor(page)) {
    await page.setViewportSize(size);
    for (const name of ['To the title', 'Free Play']) {
      await expect(button(page, name)).toBeInViewport({ ratio: 1 });
      expect((await button(page, name).boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
    const wide = await words(page).evaluate((one) => one.scrollWidth - one.clientWidth);
    expect([size.width, wide]).toEqual([size.width, 0]);
  }

  // It's the same page the next time, from the title, and the game is still as it was.
  const kept = storyIn(await saved(page));
  await goOn(page, 'To the title');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(title(page)).toHaveText(NEXT);
  await page.reload();
  await press(page, button(page, 'Start over'));
  await expect(words(page)).toContainText('You’ve played all there is so far.');
  await goOn(page, 'Keep my game');
  expect(storyIn(await saved(page))).toEqual(kept);

  // And Free Play is one press away, with the title behind it.
  await press(page, button(page, 'Carry on, Sam'));
  await goOn(page, 'Free Play');
  await expect(page.getByRole('heading', { name: 'Free Play' })).toBeVisible();
  await goOn(page, 'To the title');
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  expect(storyIn(await saved(page))).toEqual(kept);
  expect(problems).toEqual([]);
});

test('a game that waits for the rest of the story goes on by itself once that’s there', async ({
  page,
}) => {
  const player = passedTheLast();
  player.through.goOn();
  player.through.goOn();
  const problems = await openWith(page, player, '?motion=reduced');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(title(page)).toHaveText(NEXT);
  const before = storyIn(await saved(page));

  // The same page with one more level finished.
  await page.goto(`?motion=reduced&straight&finished=${FINISHED_LEVEL + 1}`);
  await press(page, button(page, 'Carry on, Sam'));
  await expect(page.locator('.screen-title')).toContainText(`Level ${FINISHED_LEVEL + 1}`);
  expect(storyIn(await saved(page))).toEqual(before);
  await goOn(page, 'Sit down');
  await expect(page.locator('.cash')).toHaveText(`Cash ${amountText(before.cash)}`);
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await expect(cards(page)).not.toHaveCount(0);
  expect(problems).toEqual([]);
});

/** Opens what a release left in a browser, one moment after another, and looks for what was there. */
async function opensAll(page: Page, release: string, there: Record<string, string>): Promise<void> {
  const folder = `src/ui/testing/releases/${release}`;
  expect(readdirSync(folder)).toHaveLength(Object.keys(there).length);
  for (const [moment, what] of Object.entries(there)) {
    const kept = readFileSync(`${folder}/${moment}.json`, 'utf8');
    await page.goto('?sounds');
    await page.evaluate(
      (all) => {
        localStorage.clear();
        Object.assign(localStorage, all);
      },
      JSON.parse(kept) as object,
    );
    await page.goto('');
    await press(page, button(page, 'Carry on, Sam'));
    await expect(page.locator(what).first(), moment).toBeVisible();
  }
}

/** The last of them had been to Free Play, and had changed every setting. */
async function hasItsSettings(page: Page): Promise<void> {
  await expect(page.locator('[data-motion="reduced"]').first()).toBeVisible();
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  await page.goto('?free-play');
  await expect(page.locator('.setup-summary')).toContainText('in the middle of a hand');
  await expect(page.getByRole('radiogroup', { name: 'Decks' }).getByLabel('6')).toBeChecked();
  await goOn(page, 'Back to my table');
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toContainText('bet $100');
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'brisk');
  await expect(page.locator('.pit')).toHaveCount(0);
}

const SINCE_THE_FIRST = {
  'in-the-first-lesson': '.lesson-says',
  'in-a-hand-in-the-kitchen': '.key-stand',
  'out-of-money-at-the-club': '.broke-scene .scene-line',
  'a-second-try-at-level-4': '.key-stand',
  'a-wrong-count-at-level-5': '.check-wrong',
};

test('whatever the first release left in a browser opens on this page, right where it was', async ({
  page,
}) => {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  // The next town is there now.
  await opensAll(page, 'first-release', {
    ...SINCE_THE_FIRST,
    'waiting-for-the-next-town': '.scene-line',
  });
  await hasItsSettings(page);
  expect(problems).toEqual([]);
});

test('whatever the release with all of Reno left in a browser opens on this page too, with the best time and a dealer at one speed', async ({
  page,
}) => {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await opensAll(page, 'reno', {
    ...SINCE_THE_FIRST,
    'in-a-lesson-about-gus': '.pit-words',
    'asked-for-the-decks-at-level-7': '.check',
    'a-second-try-at-level-8': '.key-stand',
    'shown-out-of-reno': '.scene-line',
    'waiting-for-the-next-town': '.screen-words',
  });
  await expect(title(page)).toHaveText(NEXT);
  await goOn(page, 'To the title');
  await expect(button(page, /^One deck/)).toContainText('Your best: 1.4 s');
  await press(page, button(page, 'Settings'));
  const dealer = page.getByRole('radiogroup', { name: 'Story dealer' });
  await expect(dealer.getByRole('radio', { name: 'One speed' })).toBeChecked();
  await press(page, button(page, 'Done'));
  await hasItsSettings(page);
  expect(problems).toEqual([]);
});

test('a page that the browser kept in memory hears what was changed while it was asleep', async ({
  page,
  context,
}) => {
  // Safari keeps a page as it was when somebody leaves it, and brings it up again on Back. Nothing
  // reaches it in between. No browser under test does that, so this page is deaf, and is told.
  await page.addInitScript(() => {
    const deaf = (event: Event) => event.stopImmediatePropagation();
    window.addEventListener('storage', deaf, { capture: true });
  });
  await page.goto('');
  await expect(button(page, 'Mute the sound')).toBeVisible();
  const other = await context.newPage();
  await other.goto('');
  await press(other, button(other, 'Mute the sound'));
  await press(other, button(other, 'Settings'));
  await other.getByRole('radiogroup', { name: 'Reduce motion' }).getByLabel('On').check();
  await press(other, button(other, 'Done'));
  await expect(other.getByRole('main')).toHaveAttribute('data-motion', 'reduced');
  await expect(button(page, 'Mute the sound')).toBeVisible();
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  await expect(page.getByRole('main')).toHaveAttribute('data-motion', 'reduced');
});

test('whoever left before the game was there gets it when they come back', async ({ page }) => {
  await page.route(/LevelsPage.*\.js/, (route) => route.abort());
  await page.goto('');
  await expect(page.getByText('The game didn’t load.')).toBeVisible();
  await page.unroute(/LevelsPage.*\.js/);
  await page.evaluate(() => {
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  await expect(button(page, 'Pull up a chair')).toBeVisible();
});

test('“Try again” fetches a game that didn’t load, as soon as there’s a connection', async ({
  browser,
}) => {
  // Its script, or what makes it look like something. One without the other is no game.
  for (const missing of [/LevelsPage.*\.js/, /Game.*\.css/]) {
    // Somebody new each time, whose browser has nothing of it yet.
    const context = await browser.newContext();
    const page = await context.newPage();
    const says = page.locator('.did-not-load p');
    await page.route(missing, (route) => route.abort());
    await page.goto('');
    await expect(says).toHaveText('The game didn’t load. Check your connection.');
    // It's still gone, so the page is loaded again and says the same.
    const again = page.waitForEvent('load', { timeout: 25_000 });
    await press(page, button(page, 'Try again'));
    await again;
    await expect(says).toHaveText('The game didn’t load. Check your connection.');
    await page.unroute(missing);
    await press(page, button(page, 'Try again'));
    await expect(button(page, 'Pull up a chair')).toBeVisible();
    await context.close();
  }
});

test('a level that’s tried out by its address goes on past the finished story', async ({
  page,
}) => {
  const problems = await openWith(page, passedTheLast(), `?story=${FINISHED_LEVEL + 1}`);
  await expect(page.locator('.screen-title')).toContainText(`Level ${FINISHED_LEVEL + 1}`);
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
  expect(problems).toEqual([]);
});

test('Safari, which clears what’s saved after a week, says so, and nobody else is told, nor a game on the Home Screen', async ({
  page,
}) => {
  const player = passedTheLast();
  player.through.goOn();
  player.through.goOn();
  const APPLE = 'Apple Computer, Inc.';
  // A Mac, an iPhone, an iPhone with the game on its Home Screen, and everybody else.
  for (const [vendor, standalone, says, offers] of [
    [APPLE, undefined, 1, 0],
    [APPLE, false, 1, 1],
    [APPLE, true, 0, 0],
    ['Google Inc.', undefined, 0, 0],
  ] as const) {
    await page.addInitScript(
      ([vendor, standalone]) => {
        Object.defineProperty(navigator, 'vendor', { get: () => vendor, configurable: true });
        Object.defineProperty(navigator, 'standalone', {
          get: () => standalone,
          configurable: true,
        });
      },
      [vendor, standalone] as const,
    );
    await openWith(page, player, '?motion=reduced');
    await press(page, button(page, 'Carry on, Sam'));
    await expect(title(page)).toHaveText(NEXT);
    const forgets = page.getByText('This browser clears a page you haven’t opened for a week');
    const then = page.getByText('you don’t have to play Hot Springs again');
    const home = page.getByText('Opened from your Home Screen, a game is never cleared.');
    await expect(forgets).toHaveCount(says);
    await expect(then).toHaveCount(says);
    await expect(home).toHaveCount(offers);
    await page.goto('?about');
    await expect(page.getByRole('heading', { name: 'Your game' })).toBeVisible();
    await expect(forgets).toHaveCount(says);
    await expect(then).toHaveCount(says);
    await expect(home).toHaveCount(offers);
  }
});

test('the page about the game is one press from the title and from any table, and has what it has to say', async ({
  page,
  context,
}, info) => {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto('');
  await press(page, page.getByRole('link', { name: 'About' }));
  await expect(title(page)).toHaveText('About this game');
  await screenshot(page, info, 'about');
  const about = page.locator('.about');
  await expect(about).toContainText('Nothing here can be won, lost or bought.');
  await expect(about).toContainText('a small edge over a very long run');
  await expect(about.getByRole('link', { name: '1-800-MY-RESET' })).toHaveAttribute(
    'href',
    'tel:+18006973738',
  );
  await expect(about).toContainText('Besley');
  await expect(about).toContainText('Barlow Condensed');
  // Its end can be reached, and the way back is always there.
  await about.getByRole('link').last().scrollIntoViewIfNeeded();
  await expect(about.getByRole('link').last()).toBeInViewport();
  await press(page, page.getByRole('link', { name: 'To the title' }));
  await expect(button(page, 'Pull up a chair')).toBeVisible();

  // At a table it opens beside the game, so that nobody loses their hand.
  await page.goto('?story=3&straight&motion=reduced');
  await goOn(page, 'Sit down');
  await press(page, button(page, 'Settings'));
  const link = page.getByRole('dialog').getByRole('link', { name: 'About this game' });
  await link.scrollIntoViewIfNeeded();
  const [other] = await Promise.all([context.waitForEvent('page'), press(page, link)]);
  await expect(title(other)).toHaveText('About this game');
  await expect(page.locator('.cash')).toBeVisible();
  expect(problems).toEqual([]);
});

test('every link on the pages about the game leads somewhere, and the licenses are all there', async ({
  page,
  request,
}) => {
  const links = new Set<string>();
  for (const address of ['?about', '?sounds']) {
    await page.goto(address);
    await expect(title(page)).toBeVisible();
    for (const link of await page.getByRole('link').all()) {
      links.add(await link.evaluate((one) => (one as HTMLAnchorElement).href));
    }
  }
  // These lead away on purpose: to somebody who helps, to the code, and to whoever recorded a sound.
  const elsewhere = new Set([
    'tel:+18006973738',
    'https://www.ncpgambling.org/help-treatment/',
    'https://www.gamblingtherapy.org/',
    'https://github.com/jjwinskill/the-long-count',
    ...readFileSync('docs/audio-credits.md', 'utf8').match(/https:\/\/[^\s)|>]+/g)!,
  ]);
  // Every other one stays in the game. One that doesn't would lead to a page of the site around it.
  const home = new URL('.', test.info().project.use.baseURL).href;
  const own = [...links].filter((link) => !elsewhere.has(link));
  expect(own.filter((link) => !link.startsWith(home))).toEqual([]);
  expect(own).toContain(home);
  for (const link of own) expect([link, (await request.get(link)).status()]).toEqual([link, 200]);
  const file = async (name: string) => (await request.get(name)).text();
  // Every author and every license, and not only a page that opens.
  expect(await file('sounds/credits.md')).toBe(readFileSync('docs/audio-credits.md', 'utf8'));
  expect(await file('sounds/README.txt')).toBe(readFileSync('public/sounds/README.txt', 'utf8'));
  expect(await file('font-licenses.txt')).toBe(readFileSync('public/font-licenses.txt', 'utf8'));
  const licenses = await file('licenses.md');
  for (const name of ['react', 'react-dom', 'pixi.js', 'scheduler', 'earcut']) {
    expect(licenses).toContain(`## ${name} - `);
  }
  for (const name of ['font-licenses.txt', 'licenses.md', 'sounds/credits.md', '?sounds']) {
    expect(
      own.some((link) => link.endsWith(name)),
      name,
    ).toBe(true);
  }
});

test('every page has all that it asks for, and asks for nothing from anywhere else', async ({
  page,
}) => {
  const base = new URL('.', test.info().project.use.baseURL).href;
  const wrong: string[] = [];
  const asked = new Set<string>();
  page.on('response', (response) => {
    const address = response.url();
    if (!address.startsWith('http')) return;
    asked.add(address.slice(base.length));
    // 304 is a file that the browser has already.
    const isThere = response.ok() || response.status() === 304;
    if (!address.startsWith(base) || !isThere) wrong.push(`${response.status()} ${address}`);
  });
  const there: Record<string, string> = {
    '': '.title',
    '?about': '.about',
    '?sounds': '.sounds',
    '?free-play': '.setup',
    '?story=3&straight': '.screen',
    '?scene': 'main',
    '?scene=last-night': '.scene-line',
    '?lesson=how-much': 'canvas',
    '?table': 'canvas',
    '?hands=As Jh,,8d 8s&still': 'canvas',
  };
  for (const [address, what] of Object.entries(there)) {
    await page.goto(address);
    await expect(page.locator(what).first()).toBeVisible();
    // Whatever is fetched a moment later counts too.
    await page.waitForLoadState('networkidle');
  }
  expect(wrong).toEqual([]);
  const kinds = [...asked].map((address) => /\.(\w+)$/.exec(address)?.[1]);
  for (const kind of ['js', 'css', 'woff2', 'mp3']) expect(kinds).toContain(kind);
});

test('the whole build is there, file by file', async ({ request }) => {
  const wrong: string[] = [];
  const site = process.env.E2E_SITE ?? 'reports/e2e-site';
  const files = readdirSync(site, { recursive: true })
    .map(String)
    .filter((file) => statSync(`${site}/${file}`).isFile());
  expect(files.length).toBeGreaterThan(100);
  for (const file of files) {
    const answer = await request.get(file.split('/').map(encodeURIComponent).join('/'));
    const isWhole = (await answer.body()).length === statSync(`${site}/${file}`).size;
    if (!answer.ok() || !isWhole) wrong.push(`${answer.status()} ${file}`);
  }
  expect(wrong).toEqual([]);
});

test('a connection that’s gone just before the first table is said to be gone, and nothing is lost by it', async ({
  page,
  context,
}) => {
  await page.addInitScript(hurry, 5);
  await page.goto('?free-play&seed=3&motion=reduced');
  await expect(button(page, 'Sit down')).toBeVisible();
  // The table is fetched while somebody picks one. What draws it is only fetched once it opens.
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await goOn(page, 'Sit down');
  await expect(page.getByRole('heading', { name: 'The table didn’t load' })).toBeVisible();
  await expect(page.getByText('This browser can’t draw the table.')).toHaveCount(0);
  // Trying again without a connection leaves it as it is, and doesn't lead to the browser's own page.
  await goOn(page, 'Try again');
  await expect(page.getByRole('status')).toContainText(['There’s still no connection.']);
  // There's another way than waiting for one, and the table is still there.
  await goOn(page, 'To the title');
  await goOn(page, 'Free Play');
  await expect(page.locator('.setup-summary')).toHaveText(/^Your table is still there/);
  await goOn(page, 'Back to my table');
  await expect(page.getByRole('heading', { name: 'The table didn’t load' })).toBeVisible();
  await context.setOffline(false);
  await goOn(page, 'Try again');
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Deal')).toBeVisible();
});

test('a browser that can’t draw the table is told so, and not to look at its connection', async ({
  page,
}, info) => {
  // No browser under test is like that, so this one gets nothing whatever it asks to draw on.
  await page.addInitScript(() => {
    const nothing = { value: () => null };
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', nothing);
    if ('OffscreenCanvas' in window) {
      Object.defineProperty(OffscreenCanvas.prototype, 'getContext', nothing);
    }
    Object.defineProperty(navigator, 'gpu', { get: () => undefined });
  });
  const player = new Player({}, 4, 5);
  player.playTo('table');
  await openWith(page, player, '?motion=reduced');
  const problem = page.locator('.table-problem');
  /** What it says, all of it in sight, and one button that can help. */
  const saysSo = async () => {
    await expect(problem).toContainText('This browser can’t draw the table');
    await expect(problem).not.toContainText('connection');
    await expect(button(page, 'Try again')).toHaveCount(0);
    for (const window of windowsFor(page)) {
      await page.setViewportSize(window);
      for (const one of await problem.locator('h2, p, button').all()) {
        await expect(one).toBeInViewport({ ratio: 1 });
      }
    }
  };
  // At a level, and at a table in Free Play. Both times the title is one press away.
  await press(page, button(page, 'Carry on, Sam'));
  await saysSo();
  await screenshot(page, info, 'cannot-draw');
  await goOn(page, 'To the title');
  await goOn(page, 'Free Play');
  await goOn(page, 'Sit down');
  await saysSo();
  await expect(button(page, 'To the title')).toBeFocused();
  await goOn(page, 'To the title');
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  // Trying out a level has no title.
  await page.goto('?story=4&straight&motion=reduced');
  await goOn(page, 'Sit down');
  await saysSo();
  await expect(problem.getByRole('button')).toHaveCount(0);
});

test('at a level that doesn’t load there’s a way back to the title too', async ({
  page,
  context,
}) => {
  await context.route(/LevelTable/, (route) => route.abort());
  const player = new Player({}, 4, 5);
  player.playTo('table');
  await openWith(page, player, '?motion=reduced');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(title(page)).toHaveText('The table didn’t load');
  await goOn(page, 'To the title');
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  // Trying out a level has no title.
  await page.goto('?story=4&straight&motion=reduced');
  await goOn(page, 'Sit down');
  await expect(button(page, 'Try again')).toBeVisible();
  await expect(button(page, 'To the title')).toHaveCount(0);
});

test('without a connection, something from the title that didn’t load leads back to it', async ({
  page,
  context,
}) => {
  await page.addInitScript(hurry, 5);
  await page.goto('?motion=reduced');
  await expect(button(page, 'Free Play')).toBeVisible();
  await page.waitForLoadState('networkidle');
  await context.setOffline(true);
  await press(page, button(page, 'Free Play'));
  await expect(title(page)).toHaveText('This didn’t load');
  const windows = windowsFor(page);
  /** Both buttons and what's said, all of it in the window, and none of it on the heading. */
  const isAllInSight = async (what: string) => {
    for (const window of windows) {
      await page.setViewportSize(window);
      const heading = (await title(page).boundingBox())!;
      const all = [button(page, 'To the title'), button(page, 'Try again')];
      if (what === 'after') all.push(page.locator('.still-gone'));
      for (const one of all) {
        const { x, y, width, height } = (await one.boundingBox())!;
        const isInside = x >= 0 && x + width <= window.width && y + height <= window.height;
        const isBeside = x >= heading.x + heading.width || y >= heading.y + heading.height;
        expect([what, window.width, isInside, isBeside]).toEqual([what, window.width, true, true]);
      }
    }
  };
  await isAllInSight('before');
  await goOn(page, 'Try again');
  await expect(page.locator('.still-gone')).toHaveText('There’s still no connection.');
  await isAllInSight('after');
  await goOn(page, 'To the title');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
});

test('whoever starts over can still change their mind at the name, and is asked again the next time', async ({
  page,
}, info) => {
  const player = passedTheLast();
  const problems = await openWith(page, player, '?motion=reduced');
  const before = await saved(page);
  await press(page, button(page, 'Start over'));
  await goOn(page, 'Start over');
  await expect(page.getByRole('textbox')).toBeVisible();
  await screenshot(page, info, 'start-over-name');
  const [back, mute] = await Promise.all(
    [button(page, 'Keep my game'), button(page, 'Mute the sound')].map((one) => one.boundingBox()),
  );
  const card = (await page.locator('.naming-card').boundingBox())!;
  const isClear = (one: typeof card, other: typeof card) =>
    one.x + one.width <= other.x ||
    other.x + other.width <= one.x ||
    one.y + one.height <= other.y ||
    other.y + other.height <= one.y;
  expect([isClear(back!, mute!), isClear(back!, card)]).toEqual([true, true]);
  await press(page, button(page, 'Keep my game'));
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  expect(await saved(page)).toBe(before);
  await press(page, button(page, 'Start over'));
  await expect(title(page)).toHaveText('From the very beginning?');
  expect(problems).toEqual([]);
});

/** What this lies on, or nearly: every line that's written there and everything to press. */
const under = (page: Page, what: string) =>
  page.locator(what).evaluate((one) => {
    const ROOM = 8;
    const its = one.getBoundingClientRect();
    const isNear = ({ left, right, top, bottom }: DOMRect) =>
      left < its.right + ROOM &&
      right > its.left - ROOM &&
      top < its.bottom + ROOM &&
      bottom > its.top - ROOM;
    const found: string[] = [];
    const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      // What's only read out isn't seen, and what's written in a picture is a part of the picture.
      const isPlain = text.textContent!.trim() && !text.parentElement!.closest('.unseen, svg');
      if (!isPlain || one.contains(text)) continue;
      range.selectNodeContents(text);
      if ([...range.getClientRects()].some(isNear)) found.push(text.textContent!);
    }
    for (const key of document.querySelectorAll('button, a')) {
      if (isNear(key.getBoundingClientRect())) found.push(`a button: ${key.textContent}`);
    }
    return found;
  });

test('a browser that’s full says so on every page between two tables, and never on top of what’s there', async ({
  page,
}, info) => {
  // Full from the start, but for what this test puts there itself.
  await page.addInitScript(() => {
    if (!location.search.includes('full')) return;
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await page.addInitScript(hurry, 5);
  const carryOn = async (story: string, address: string) => {
    await page.goto('?sounds');
    await page.evaluate(([key, saved]) => localStorage.setItem(key!, saved!), [GAME, story]);
    await page.goto(`?full&motion=reduced${address}`);
    await press(page, button(page, 'Carry on, Sam'));
  };
  /** On the page that's there now, in every window: the whole note, and nothing under it. */
  const isClear = async (heading: string) => {
    await expect(title(page)).toHaveText(heading);
    for (const window of windowsFor(page)) {
      await page.setViewportSize(window);
      const note = page.locator('.not-kept');
      await expect(note).toHaveText(/^This browser isn’t saving your game\./);
      await expect(note).toBeInViewport({ ratio: 1 });
      const at = [heading, window.width];
      expect([...at, await under(page, '.not-kept')]).toEqual([...at, []]);
    }
  };

  // From the last report card on, which is how everybody comes to the page that waits.
  await carryOn(passedTheLast().memory.getItem(GAME)!, '');
  await isClear('You passed');
  await goOn(page, 'Go on');
  await press(page, button(page, /^Skip/));
  await isClear(meantimeAfter(FINISHED_LEVEL).title);
  await goOn(page, 'Go on');
  await isClear(NEXT);
  await screenshot(page, info, 'whats-next-not-kept');
  // Nothing beside the note says that it's saved after all.
  await expect(words(page)).not.toContainText('It’s saved in this browser');
  await expect(words(page)).not.toContainText('Your game waits');
  await expect(words(page)).toContainText('Until then');

  // Every other page there is between two tables.
  const failed = new Player({ neverRaises: true, always: 9 }, 4, 5);
  failed.playTo('report card');
  await carryOn(failed.memory.getItem(GAME)!, '');
  await isClear('Not this time');
  await carryOn(new Player({}, 4, 5).memory.getItem(GAME)!, '&straight');
  await isClear(levelOf({ level: 4 }).skill);
  const all = { ...passedTheLast().story, level: LAST_NIGHT.level, step: 'the end for now' };
  const memory = new Memory();
  new SaveSlot(memory, 'game', 'test').take(all);
  await carryOn(memory.getItem(GAME)!, '&finished=10');
  await isClear('That’s all for now');
});

test('the page about the game opens beside a game that this browser can’t keep', async ({
  page,
  context,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked');
      },
    });
  });
  await page.addInitScript(hurry, 5);
  await page.goto('?motion=reduced');
  const about = page.getByRole('link', { name: 'About' });
  await expect(about).toBeVisible();
  // There's nothing to lose yet.
  await expect(about).not.toHaveAttribute('target');
  await page.goto('?free-play&motion=reduced');
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Leave, and carry on later'));
  await expect(page.locator('.title-note')).toContainText('isn’t keeping your table');
  const [other] = await Promise.all([context.waitForEvent('page'), press(page, about)]);
  await expect(title(other)).toHaveText('About this game');
  await press(page, button(page, 'Free Play'));
  await expect(button(page, 'Back to my table')).toBeVisible();
});
