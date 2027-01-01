import { expect, test, type Page } from '@playwright/test';
import { dollars } from '../src/engine/money.ts';
import { chanceOfGoingBroke } from '../src/progress/going-broke.ts';
import type { Aid } from '../src/progress/aids.ts';
import type { Place } from '../src/progress/levels.ts';
import { SaveSlot, UPGRADES } from '../src/progress/save.ts';
import { levelOf } from '../src/progress/story.ts';
import type { Game } from '../src/ui/levels/playthrough.ts';
import { Memory, Player, type Robot } from '../src/ui/levels/testing/robot.ts';
import { brokeChanceText, failedText, wrongText } from '../src/ui/levels/words.ts';
import { button, cards, isPhone, press, watchForProblems, wheel, hurry } from './at-a-table.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const PHONES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
];

const GAME = 'the-long-count.game';
const TRIAL = 'the-long-count.trial';

/** Opens the game, five times as fast as usual, and collects anything that goes wrong on the page. */
async function open(page: Page, address: string): Promise<string[]> {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

/** Somebody has played this far already, in the same browser. */
async function openAt(page: Page, player: Player, address: string): Promise<string[]> {
  return openSaved(page, player.memory.getItem(GAME)!, address);
}

async function openSaved(page: Page, saved: string, address: string): Promise<string[]> {
  await page.addInitScript(
    ({ saved, places }) => {
      // Only the first time. After that the page's own saves count.
      if (sessionStorage.getItem('begun')) return;
      sessionStorage.setItem('begun', 'yes');
      for (const place of places) localStorage.setItem(place, saved);
    },
    { saved, places: [GAME, TRIAL] },
  );
  return open(page, address);
}

/** Carries on with somebody's game, but for these changes to it. It can be done again on the same page. */
async function openChanged(page: Page, player: Player, change: Partial<Game>): Promise<Game> {
  const memory = new Memory();
  const story = Object.assign(structuredClone(player.story) as Game, change);
  new SaveSlot<Game>(memory, 'game', 'test').take(story);
  await page.goto('about:blank');
  await page.addInitScript(
    ([key, saved]) => localStorage.setItem(key!, saved!),
    [GAME, memory.getItem(GAME)!],
  );
  // Whichever level it's at: the rest of the story is there for these tests, finished or not.
  await page.goto('?motion=reduced&finished=10');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(page.locator(story.step === 'table' ? '.around' : '.screen')).toBeVisible();
  return story;
}

/** A game played by a robot from this level on, up to some moment. */
function playedTo(robot: Robot, level: number, until: (player: Player) => void, seed = 5): Player {
  const player = new Player(robot, level, seed);
  until(player);
  return player;
}

const cash = (page: Page) => page.locator('.cash');
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const words = (page: Page) => page.locator('.screen-words');
const question = (page: Page) =>
  page.getByRole('heading', { level: 2, name: /^(What’s|How many)/ });

/** What the scene before level 1 is called, for somebody who can't see it. */
const OPENING = 'Earl’s kitchen, March 1964';

/** Past the scenes and lessons before this level, to the page right before its table. */
async function toTheTable(page: Page): Promise<void> {
  const saved = await page.evaluate((key) => localStorage.getItem(key)!, GAME);
  const memory = new Memory();
  memory.setItem(GAME, saved);
  const found = new SaveSlot<Game>(memory, 'game', 'test').look();
  if (found.kind !== 'game') throw new Error('There’s no game to go on with.');
  new SaveSlot<Game>(memory, 'game', 'test').take({
    ...found.game,
    at: { part: 99, bookmark: null },
  });
  await page.goto('about:blank');
  await page.goto('?table');
  await page.evaluate(
    ([key, saved]) => localStorage.setItem(key!, saved!),
    [GAME, memory.getItem(GAME)!],
  );
  await page.goto('');
  await press(page, page.getByRole('button', { name: /^Carry on/ }));
}

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

/** Answers a count check with 0, whatever is asked. */
async function answerZero(page: Page): Promise<void> {
  await expect(question(page)).toBeVisible();
  if (!isPhone(page)) await page.getByRole('textbox').fill('0');
  await press(page, button(page, /^That’s it/));
}

test('a new player gets from the title to the first table, and the name stays in the browser', async ({
  page,
}, info) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url() + (request.postData() ?? '')));
  const problems = await open(page, '');
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Quillon');
  await press(page, button(page, 'That’s me'));

  await expect(title(page)).toHaveText(OPENING);
  await press(page, button(page, /^Skip/));
  await press(page, button(page, 'Teach me'));
  await expect(title(page)).toHaveText('Hit or stand');
  // As if the lessons were done, which `lessons.spec.ts` does.
  await toTheTable(page);
  await expect(words(page)).toContainText('Plays: at least 90% right');
  await screenshot(page, info, 'level-1');
  await goOn(page, 'Sit down');
  await expect(cash(page)).toHaveText('Matchsticks 200');
  await expect(title(page)).toHaveText('Level 1');

  // It's all still there the next time, under that name.
  await page.reload();
  await expect(button(page, 'Carry on, Quillon')).toBeVisible();
  await press(page, button(page, 'Carry on, Quillon'));
  await expect(cash(page)).toHaveText('Matchsticks 200');
  expect(asked.length).toBeGreaterThan(5);
  expect([...asked, page.url()].filter((address) => address.includes('Quillon'))).toEqual([]);
  expect(problems).toEqual([]);
});

test('a report card with help that was asked for never says that nothing went wrong', async ({
  page,
}) => {
  const robot: Robot = { neverRaises: true, asks: true };
  const player = playedTo(robot, 7, (one) => one.playTo('report card'));
  await openAt(page, player, '?story=7&motion=reduced');
  await expect(title(page)).toHaveText('Not this time');
  await expect(words(page)).toContainText(
    /You asked for help with a bet \d+ times\. Each one counts as a wrong answer\./,
  );
  await expect(words(page)).not.toContainText('Nothing at all.');
});

test('every page has this player’s own numbers on it, and not some other ones', async ({
  page,
}) => {
  // Every amount is another one, so that none can stand in for another.
  const opened = async (place: Place, player: Player, change: Partial<Game>) => {
    const story = await openChanged(page, player, { from: 2, ...change });
    await expect(page.locator('.screen')).toHaveAttribute('data-place', place);
    await expect(page.locator('.screen')).toHaveClass(/screen-still/);
    return story;
  };
  const has = async (...texts: string[]) => {
    for (const text of texts) await expect(page.locator('.screen')).toContainText(text);
  };

  await opened(
    'reno',
    playedTo({}, 7, () => {}),
    {
      triesBefore: 2,
      // Past the four lessons before it.
      at: { part: 4, bookmark: null },
      cash: dollars(1_234.5),
      owes: dollars(800),
      broughtBack: ['bet advice'],
    },
  );
  await has('Level 7, try 3', 'Judging the decks left', 'A casino in Reno. Two decks.');
  await has('Bets: at least 92% right', 'then only when you ask: bet advice.');
  await has('You have $1,234.50. You need at least $5,000 to sit down.');
  await has('Earl lends you the $3,765.50 that’s missing.', 'You owe Earl $4,565.50.');

  // Nobody tells them what to bet at level 8, unless that help has come back for another try.
  const alone = 'New: nobody tells you what to bet any more.';
  const beforeEight = playedTo({}, 8, () => {});
  const at = { part: 99, bookmark: null };
  await opened('reno', beforeEight, { at });
  await has('New: the true count has to be exact.', alone);
  await opened('reno', beforeEight, { at, triesBefore: 1, broughtBack: ['bet advice'] });
  await has('Level 8, try 2', 'New: the true count has to be exact.');
  await expect(page.locator('.screen')).not.toContainText(alone);

  const robot = { chartAlone: true, neverRaises: true };
  const chartAlone = playedTo(robot, 8, (one) => one.playTo('report card'));
  const staked = Array.from({ length: 60 }, (_, at) => ({ count: at % 5, bet: 8 }));
  const lost = await opened('reno', chartAlone, {
    broughtBack: ['bet advice'],
    startedWith: dollars(10_000),
    cash: dollars(1_234.5),
    lent: dollars(2_000),
    owes: dollars(5_500),
    card: { ...chartAlone.story.card, staked },
  });
  await has('Level 8: Plays that change with the count', 'Not this time');
  await has('Needs 95%', 'Needs 98%');
  await has(
    ...failedText(lost.card, levelOf(lost)),
    'don’t count for raising your bet and the plays',
  );
  await has('The bet advice and play advice are there for the first 12 hands.');
  await has('At the table you lost $10,765.50.', 'Earl lent you $2,000 on the way.');
  await has('You have $1,234.50.', 'You owe Earl $5,500.');
  const chance = (cash: number) => brokeChanceText(chanceOfGoingBroke(levelOf(lost), staked, cash));
  expect(chance(lost.cash)).not.toBe(chance(lost.startedWith));
  await has(`${chance(lost.startedWith)}, if you sat down here again with $10,000`);
  const { wrong } = lost.card;
  await expect(page.locator('.wrong li')).toHaveText(
    wrong.slice(0, 5).map((one) => `Hand ${one.hand} ${wrongText(one, levelOf(lost))}`),
  );

  const good = playedTo({}, 7, (one) => one.playTo('report card'));
  await opened('reno', good, {
    startedWith: dollars(5_000),
    cash: dollars(7_500),
    lent: 0,
    owes: 0,
  });
  await has('You passed', 'The weeks after this bring you $10,000.');
  await has('At the table you won $2,500.', 'You have $7,500.');

  // In the kitchen it's matchsticks, and nobody goes broke.
  const kitchen = playedTo({}, 1, (one) => one.playTo('report card'));
  await opened('kitchen', kitchen, {
    matchsticks: dollars(230),
    startedWith: dollars(200),
    lent: 0,
  });
  await has('Level 1: Basic strategy', 'On to the next level.', 'you won 30 matchsticks.');
  await expect(page.locator('.screen')).not.toContainText('Chance of going broke');

  const weeks = playedTo({}, 6, (one) => one.playTo('montage'));
  await opened('reno', weeks, { paid: dollars(6_000), cash: dollars(8_500), owes: dollars(300) });
  await has('After level 6', '+$6,000', 'You have $8,500. A casino in Reno takes $5,000');
  await expect(button(page, 'On to level 7')).toBeVisible();
  await opened('stripCasino', weeks, { level: 10, paid: dollars(150_000), cash: dollars(250_000) });
  await has('After level 9', '+$150,000', 'You have $250,000. Calloway’s casino takes $200,000');
  await expect(button(page, 'Go on')).toBeVisible();
  await opened('calloways', weeks, {
    level: 10,
    step: 'the end for now',
    cash: dollars(250_000),
    owes: 700_00,
  });
  await has('You have $250,000, and you owe Earl $700.');
  await expect(button(page, 'Back to the title')).toBeVisible();
});

test('a table in the middle of a game belongs to that game, and so does what’s behind its settings', async ({
  page,
}) => {
  const settings = page.getByRole('dialog');
  // They began at level 1, have failed here once, and have switched the pit boss off.
  const back: Partial<Game> = { from: 1, broughtBack: ['bet advice'], settings: { heat: false } };
  const atSeven = playedTo({}, 7, (one) => one.playTo('table'));
  await openChanged(page, atSeven, back);
  await expect(title(page)).toHaveText('Level 7');
  await press(page, button(page, 'Settings'));
  await expect(settings).toContainText('Level 7: Judging the decks left');
  await expect(settings).toContainText('There for 12 hands, then only when you ask: bet advice.');
  // What it takes to pass is said for this player too: nobody's there to walk away from.
  await expect(settings).toContainText('New: it asks for the decks left too');
  await expect(settings).not.toContainText('if you leave during a shoe');
  // Switched off in this very game, from before there were settings for all of it.
  const boss = settings.getByRole('radiogroup', { name: 'Pit boss' });
  await expect(boss.getByRole('radio', { name: 'Off' })).toBeChecked();
  // And at level 8 nobody tells them what to bet, unless that help has come back.
  const atEight = playedTo({}, 8, (one) => one.playTo('table'));
  for (const broughtBack of [[], ['bet advice']] satisfies Aid[][]) {
    await openChanged(page, atEight, { broughtBack });
    await press(page, button(page, 'Settings'));
    await expect(settings).toContainText('New: the true count has to be exact.');
    const alone = settings.getByText('New: nobody tells you what to bet any more.');
    await expect(alone).toHaveCount(broughtBack.length === 0 ? 1 : 0);
  }
  // The settings go for the whole game, so they're the same at a level where nobody watches yet.
  await openChanged(
    page,
    playedTo({}, 3, (one) => one.playTo('table')),
    {},
  );
  await press(page, button(page, 'Settings'));
  await expect(settings).toContainText('Level 3: The running count through a hand');
  await expect(button(page, 'Leave, and carry on later')).toBeVisible();
  await expect(boss.getByRole('radio', { name: 'Off' })).toBeChecked();
  await expect(boss).toContainText('In Free Play, and from level 7 in the Story');
  await expect(settings).toContainText('Dealing speed: Slow');
  await expect(settings).toContainText('Three right counts in a row make it faster.');

  // What's lent now comes on top of what they owe already.
  const allIn = { allIn: true };
  await openChanged(
    page,
    playedTo(allIn, 7, (one) => one.playToTable('broke')),
    {
      owes: dollars(700),
    },
  );
  await press(page, button(page, /^Skip/));
  await expect(page.locator('.news')).toHaveText(
    'Earl lent you $1,000. You owe him $1,700, and your grades stay as they are.',
  );
  await openChanged(
    page,
    playedTo(allIn, 1, (one) => one.playToTable('broke')),
    {},
  );
  await expect(page.locator('.leaving h2')).toHaveText('You’re out of matchsticks');

  // Whoever throws them out is the one who was watching.
  const out = playedTo({ leavesEarly: 9 }, 9, (one) =>
    one.playUntil(() => one.isAt('over') && one.sitBack().over!.how === 'thrown out'),
  );
  await openChanged(page, out, {});
  await expect(page.locator('.leaving')).toContainText('Mr. Pruitt hangs up.');
});

test('reduce motion goes for every page there is, from the title to a second tab', async ({
  page,
  context,
}) => {
  const isStill = () => expect(page.getByRole('main')).toHaveAttribute('data-motion', 'reduced');
  await page.goto('?motion=reduced');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await isStill();
  await press(page, button(page, 'Pull up a chair'));
  await expect(page.getByRole('textbox')).toBeVisible();
  await isStill();
  await page.goto('?story=6&straight&before=opening&motion=reduced');
  await expect(page.locator('.scene-line')).toBeVisible();
  await isStill();
  await press(page, button(page, /^Skip/));
  await expect(page.locator('.screen-still')).toBeVisible();
  const other = await context.newPage();
  await other.goto('?story=6&motion=reduced');
  await expect(title(page)).toHaveText('You’re playing somewhere else');
  await expect(page.locator('.screen-still')).toBeVisible();
});

test('the first cards can be chosen for a level that’s being tried out', async ({ page }) => {
  await page.addInitScript(hurry, 5);
  await page.goto('?story=2&straight&pace=full&shoe=10 6 5 A');
  await goOn(page, 'Sit down');
  await press(page, button(page, /^Add 5 /));
  await press(page, button(page, 'Deal'));
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/: 10 of .*, 5 of .*; 15,/);
  await expect(cards(page).filter({ hasText: /^Dealer/ })).toHaveText(/: 6 of/);
});

test('every level has a table of its own: how fast, with whom, and for how much', async ({
  page,
}) => {
  const tables = [
    { level: 1, pace: 'tap', others: 0, chip: '1 matchstick', cash: 'Matchsticks 200' },
    // Nobody's watching here, but somebody talks.
    { level: 3, pace: 'slow', others: 1, chip: '$5', cash: 'Cash $200', boss: /It’s a condition/ },
    { level: 7, pace: 'brisk', others: 3, chip: '$25', cash: 'Cash $5,000', boss: /^Gus/ },
    { level: 9, pace: 'full', others: 4, chip: '$25', cash: 'Cash $20,000', boss: /^Mr\. Pruitt/ },
  ] as const;
  await page.addInitScript(hurry, 5);
  for (const table of tables) {
    await page.goto(`?story=${table.level}&straight&seed=1`);
    await goOn(page, 'Sit down');
    await expect(cash(page)).toHaveText(table.cash);
    await expect(page.locator('.game')).toHaveAttribute('data-pace', table.pace);
    await expect(title(page)).toHaveText(`Level ${table.level}`);
    await expect(page.getByRole('button', { name: /^Add / }).first()).toHaveAccessibleName(
      `Add ${table.chip}`,
    );
    // The others bet first, one after another. Once the player's chip is there, so is each of theirs.
    await press(page, page.getByRole('button', { name: /^Add / }).first());
    await expect(cards(page).filter({ hasText: /^Seat 3: bet/ })).toHaveCount(1);
    await expect(cards(page).filter({ hasText: /^Seat \d: bet/ })).toHaveCount(table.others + 1);
    const boss = page.locator('.pit-words');
    if ('boss' in table) await expect(boss).toHaveText(table.boss);
    else await expect(boss).toHaveCount(0);
  }
  // Another speed is only for trying a level out.
  await page.goto('?story=9&seed=1&pace=slow&motion=reduced');
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'slow');
  await expect(page.locator('.game')).toHaveClass(/game-still/);
});

test('no two new games are dealt the same cards, unless somebody asks for that', async ({
  page,
}) => {
  const seedOf = async (address: string, key: string) => {
    await page.goto(address);
    if (key === GAME) {
      await press(page, button(page, 'Pull up a chair'));
      await page.getByRole('textbox').fill('Sam');
      await press(page, button(page, 'That’s me'));
    }
    await expect(page.locator(key === GAME ? '.scene-line' : '.screen')).toBeVisible();
    return page.evaluate((key) => {
      const [, game] = localStorage.getItem(key)!.split('\n');
      localStorage.clear();
      return (JSON.parse(game!) as { seed: number }).seed;
    }, key);
  };
  const seeds = [
    await seedOf('', GAME),
    await seedOf('', GAME),
    await seedOf('?story=6&straight', TRIAL),
    await seedOf('?story=6&straight', TRIAL),
  ];
  expect(new Set(seeds).size).toBe(4);
  expect(await seedOf('?story=6&straight&seed=12', TRIAL)).toBe(12);
});

test('a report card has a sign in front of everything it judges, and not only a color', async ({
  page,
}) => {
  const robot = { neverRaises: true };
  await openAt(
    page,
    playedTo(robot, 7, (one) => one.playTo('report card')),
    '?story=7',
  );
  const signs = (places: string) =>
    page
      .locator(places)
      .evaluateAll((all: Element[]) =>
        all.map((one) => /[✓✕]/.exec(getComputedStyle(one, '::before').content)?.[0] ?? 'nothing'),
      );
  // Only the bets weren't good enough, and only raising them.
  await expect(page.locator('.grades h2')).toHaveText(['Count', 'Bets', 'Plays']);
  expect(await signs('.grades h2')).toEqual(['✓', '✕', '✓']);
  expect(await signs('.skill-lines li')).toEqual(['✓', '✕', '✓', '✓']);
  // A level that was failed anyway doesn't wait for the last of them, and that one gets no sign.
  const player = playedTo(robot, 7, (one) => one.playTo('report card'));
  const { card } = player.story;
  const skills = { ...card.skills, 'decks left late': { right: 0, asked: 0 } };
  await openChanged(page, player, { card: { ...card, skills } });
  const last = page.locator('.skill-lines li').last();
  await expect(last).toHaveText('Judging the decks left, late in the shoe: never came up');
  expect(await signs('.skill-lines li')).toEqual(['✓', '✕', '✓', 'nothing']);
});

test('a report card says which lines leave out the hands with help, and nothing when none does', async ({
  page,
}) => {
  if (isPhone(page)) await page.setViewportSize({ width: 667, height: 375 });
  const cards = new Map(
    [7, 8, 9].map((level) => [level, playedTo({}, level, (one) => one.playTo('report card'))]),
  );
  const said: [level: number, broughtBack: Aid[], names: string | null][] = [
    // At level 8 the play advice is there at first. At the other two nothing is, until it comes back.
    [8, [], 'the plays'],
    [7, [], null],
    [9, [], null],
    // What the running count helps with has no line of its own.
    [9, ['running count'], null],
    [8, ['running count'], 'the plays'],
    // The lines for the decks left never leave anything out, even with the true count there.
    [7, ['true count'], 'the true counts'],
    [
      9,
      ['true count', 'bet advice', 'play advice'],
      'the true counts, raising your bet and the plays',
    ],
  ];
  for (const [level, broughtBack, names] of said) {
    await openChanged(page, cards.get(level)!, { broughtBack });
    await expect(page.locator('.skill-lines li')).toHaveCount(4);
    const note = page.locator('.fine-print');
    if (names === null) {
      await expect(note).toHaveCount(0);
      continue;
    }
    await expect(note).toHaveText(
      `The first ${level === 9 ? 20 : 12} hands don’t count for ${names}, because help was on the table.`,
    );
    const cutOff = await note.evaluate((line) => {
      const around = line.closest('.screen-words')!;
      return around.scrollWidth > around.clientWidth || line.scrollWidth > line.clientWidth;
    });
    expect([level, broughtBack, cutOff]).toEqual([level, broughtBack, false]);
  }
});

test('the name can be typed with nothing on top of the question', async ({ page }) => {
  await open(page, '');
  await press(page, button(page, 'Pull up a chair'));
  const question = (await page.getByRole('heading', { level: 1 }).boundingBox())!;
  const mute = (await button(page, /sound$/).boundingBox())!;
  const apart =
    mute.x >= question.x + question.width ||
    mute.x + mute.width <= question.x ||
    mute.y >= question.y + question.height ||
    mute.y + mute.height <= question.y;
  expect(apart).toBe(true);
});

test('the title of the game opens without fetching the table', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await open(page, '');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await page.waitForLoadState('networkidle');
  expect(asked.filter((address) => /LevelTable|table-screen|pixi|Renderer/i.test(address))).toEqual(
    [],
  );
  await expect(page.locator('canvas')).toHaveCount(0);
});

test('a page that’s closed in the middle of a hand opens at the same hand, bet and all', async ({
  page,
}) => {
  const problems = await open(
    page,
    '?story=6&straight&seed=4&pace=full&shoe=10 10 9 6 9 5 8 7 6 9',
  );
  await goOn(page, 'Sit down');
  await expect(cash(page)).toHaveText('Cash $2,000');
  await press(page, button(page, /^Add \$100/));
  await press(page, button(page, 'Deal'));
  // While the cards are still in the air, the bet is gone already.
  await expect(cards(page)).not.toHaveCount(0);
  await page.reload();
  await expect(cash(page)).toHaveText('Cash $1,900');
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  const before = await cards(page).allInnerTexts();
  expect(before.length).toBe(4);

  // And once it's the player's turn, everything's where it was.
  await page.reload();
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  expect(await cards(page).allInnerTexts()).toEqual(before);
  await expect(cash(page)).toHaveText('Cash $1,900');
  await press(page, button(page, 'Stand'));
  await expect(button(page, /^Add \$100/)).toBeVisible();
  const after = await cash(page).innerText();
  await page.reload();
  await expect(cash(page)).toHaveText(after);
  expect(problems).toEqual([]);
});

test('closing the page is no way out of a count check, or of a wrong answer', async ({ page }) => {
  // At level 2 the count is asked for after every hand. This one comes to −1.
  await open(page, '?story=2&straight&seed=4&pace=full&shoe=10 10 9 7 5');
  await goOn(page, 'Sit down');
  await press(page, button(page, /^Add 5/));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(question(page)).toBeVisible();
  await page.reload();
  await expect(question(page)).toHaveText('What’s the running count?');
  // Nothing on the page says what it is.
  await expect(page.locator('.plate')).toHaveCount(0);
  await expect(page.locator('.says')).toHaveText('');
  await answerZero(page);
  await expect(page.locator('.verdict')).toHaveText('It’s −2, and you said 0.');
  await page.reload();
  await expect(page.locator('.verdict')).toHaveText('It’s −2, and you said 0.');
  await expect(page.getByRole('list', { name: 'The cards again' })).toBeVisible();
});

test('walking away from a level asks for the count first, and only loses the shoe that’s left', async ({
  page,
}) => {
  const player = playedTo({}, 7, (one) =>
    // Three hands into a shoe that isn't the first.
    one.playUntil(() => {
      const { hands, shoe } = one.story.card;
      return shoe.hands === 3 && hands > 3 && one.isAt('bet');
    }),
  );
  const { hands } = player.story.card;
  await openAt(page, player, '?story=7&pace=full');
  const has = await cash(page).innerText();
  await press(page, button(page, /^Walk away/));
  await answerZero(page);
  // Past the cards of the wrong answer, however many buttons that takes.
  const on = button(page, /^(Next hand|Show them all)/);
  await expect(async () => {
    if (await on.isVisible()) await on.click({ timeout: 500 });
    const left = page.getByRole('region', { name: 'You walk away' });
    await expect(left).toBeVisible({ timeout: 200 });
  }).toPass({ intervals: [200], timeout: 25_000 });
  // It's still over after closing the page.
  await page.reload();
  await expect(page.locator('.leaving')).toContainText(
    'Your grades come along, but for the last 3 hands: from a shoe you leave, only mistakes count.',
  );
  await goOn(page, 'Another table');
  await expect(cash(page)).toHaveText(has);
  // The level goes on, with the shoes that were played to the end.
  await press(page, button(page, 'Settings'));
  await expect(page.getByRole('dialog')).toContainText(`${hands - 3} hands of at least 40`);
});

test('a passed level shows its grades, pays, and leads to the next one', async ({ page }, info) => {
  const player = playedTo({}, 6, (one) => one.playToTable('over'));
  const problems = await openAt(page, player, '?story=6&straight&motion=reduced');
  await expect(page.getByRole('region', { name: 'That’s the night' })).toBeVisible();
  await goOn(page, 'See how you did');

  await expect(title(page)).toHaveText('You passed');
  const grades = page.getByRole('list', { name: 'Your grades' }).getByRole('listitem');
  await expect(grades).toHaveCount(3);
  await expect(grades.first()).toContainText('100%');
  await expect(words(page)).toContainText('Raising your bet at a good count');
  await expect(words(page)).toContainText('Less than 1%, if you sat down here again with $2,000');
  await expect(words(page)).toContainText('Nothing at all.');
  await screenshot(page, info, 'report-card-passed');
  const money = await words(page).innerText();
  const had = Number(/You have \$([\d,.]+)\./.exec(money)![1]!.replaceAll(',', ''));
  await goOn(page, 'Go on');

  await expect(title(page)).toHaveText('Weeks of play');
  await expect(words(page)).toContainText('+$6,000');
  await screenshot(page, info, 'montage');
  await goOn(page, 'On to level 7');
  await expect(title(page)).toHaveText('Judging the decks left');
  const has = (had + 6_000).toLocaleString('en-US');
  await expect(words(page)).toContainText(`You have $${has}`);
  // Coming back later doesn't pay it again.
  await page.reload();
  await expect(words(page)).toContainText(`You have $${has}`);
  expect(problems).toEqual([]);
});

test('a failed level says what was wrong, and brings back the help for it and no other', async ({
  page,
}, info) => {
  const player = playedTo({ neverRaises: true }, 7, (one) => one.playTo('report card'));
  await openAt(page, player, '?story=7&straight&pace=full&motion=reduced');
  await expect(title(page)).toHaveText('Not this time');
  await expect(page.locator('.outcome')).toContainText('You raised your bet at 0 of');
  await expect(words(page)).toContainText('The bet advice is there for the first 12 hands.');
  await expect(page.locator('.skill-lines .short')).toContainText('0 of');
  await expect(page.locator('.wrong li').first()).toHaveText(
    /^Hand \d+ You bet \$25 at a true count of \+\d+\. That’s a good count: \$50 or more\.$/,
  );
  // What to work on comes right after the grades, a few at first and all of them on request.
  await expect(page.locator('.wrong li')).toHaveCount(5);
  const { wrong } = player.story.card;
  await screenshot(page, info, 'report-card-failed');
  await button(page, `Show the other ${wrong.length - 5}`).click();
  await expect(page.locator('.wrong li')).toHaveCount(wrong.length);
  // Whoever can't see the page hears it with the button.
  await expect(button(page, 'Try again')).toHaveAccessibleDescription(
    /You raised your bet at 0 of/,
  );
  await goOn(page, 'Try again');

  await expect(page.locator('.screen-title')).toContainText('Level 7, try 2');
  await expect(words(page)).toContainText('only when you ask: bet advice.');
  await goOn(page, 'Sit down');
  // It's there without asking, and the other one isn't.
  await expect(page.locator('.plate-bet-advice b')).toHaveText('$25');
  await expect(button(page, 'Show true count')).toBeVisible();
  await screenshot(page, info, 'level-7-second-try');
});

test('an aid that goes away says so, and what asking for it costs', async ({ page }) => {
  const player = playedTo({}, 3, (one) =>
    one.playUntil(() => one.story.card.hands === 20 && one.isAt('bet')),
  );
  await openAt(page, player, '?story=3&pace=full');
  const news = page.locator('.news');
  await expect(news).toContainText('The running count is hidden now.');
  // On top of nothing but felt, in every window.
  await page.addStyleTag({ content: '.news { letter-spacing: 0.02em !important }' });
  for (const size of isPhone(page) ? PHONES : [{ width: 1440, height: 900 }]) {
    await page.setViewportSize(size);
    await page.waitForTimeout(200);
    const box = (await news.boundingBox())!;
    const under = await page.locator('.spot > *, .key, .plate').evaluateAll(
      (all, { x, y, width, height }) =>
        all
          .filter((one) => {
            const { left, top, right, bottom } = one.getBoundingClientRect();
            return left < x + width && right > x && top < y + height && bottom > y;
          })
          .map((one) => one.textContent),
      box,
    );
    expect([size.width, ...under]).toEqual([size.width]);
  }
  const ask = button(page, 'Show running count');
  await expect(ask).toHaveAccessibleDescription('Counts as much as a wrong answer.');
  await expect(page.locator('.plate-card-values')).toBeVisible();
  await press(page, ask);
  await expect(page.locator('.plate-running-count b')).toHaveText(/^[+−]?\d+$/);
  // By the next hand it's no news any more.
  await press(page, button(page, 'Add $5'));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  await expect(news).toHaveCount(0);
});

test('a game that’s opened in another tab stops in the first, and can be taken back', async ({
  page,
  context,
}, info) => {
  const player = playedTo({}, 6, (one) => one.playTo('table'));
  await openAt(page, player, '?story=6&pace=full');
  await expect(cash(page)).toHaveText('Cash $2,000');

  const other = await context.newPage();
  await other.goto('?story=6&pace=full');
  await expect(cash(other)).toHaveText('Cash $2,000');
  await expect(title(page)).toHaveText('You’re playing somewhere else');
  await expect(page.locator('.screen')).toHaveAttribute('data-place', 'reno');
  await screenshot(page, info, 'two-tabs');
  await expect(cash(page)).toHaveCount(0);

  await press(other, button(other, /^Add \$100/));
  await press(other, button(other, 'Deal'));
  await expect(cash(other)).toHaveText('Cash $1,900');
  // Whatever happened there has happened here too.
  await goOn(page, 'Play here instead');
  await expect(cash(page)).toHaveText('Cash $1,900');
  await expect(title(other)).toHaveText('You’re playing somewhere else');
});

test('a damaged save starts fresh and says so, and the sound stays as it was', async ({
  page,
}, info) => {
  const player = playedTo({}, 6, (one) => one.playTo('montage'));
  const saved = player.memory.getItem(GAME)!;
  await page.addInitScript(
    ({ key, text }) => {
      if (localStorage.getItem('the-long-count.sound')) return;
      localStorage.setItem(key, text);
      const sound = { muted: true, table: 3, room: 4, music: 5 };
      localStorage.setItem('the-long-count.sound', JSON.stringify(sound));
    },
    { key: GAME, text: saved.replace('"cash":', '"cash":9') },
  );
  const problems = await open(page, '');
  await expect(page.getByText('Your saved game was damaged')).toBeVisible();
  await expect(button(page, /^Carry on/)).toHaveCount(0);
  await screenshot(page, info, 'damaged-save');
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Sam');
  await press(page, button(page, 'That’s me'));
  await expect(title(page)).toHaveText(OPENING);
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  const sound = await page.evaluate(() => localStorage.getItem('the-long-count.sound'));
  expect(JSON.parse(sound!)).toEqual({ muted: true, table: 3, room: 4, music: 5 });
  await page.reload();
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  expect(problems).toEqual([]);
});

test('starting over asks first, and keeping the game keeps all of it', async ({ page }) => {
  const player = playedTo({}, 6, (one) => one.playTo('montage'));
  // Somebody with a game that has gone on for a while.
  Object.assign(player.story, { cash: dollars(4_321), owes: dollars(650) });
  player.through.setPlace(0, null);
  await openAt(page, player, '?finished=10');
  await press(page, button(page, 'Start over'));
  await expect(words(page)).toHaveText(
    'You’re at level 7 with $4,321, and you owe Earl $650. A new game takes its place.',
  );
  await goOn(page, 'Keep my game');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(title(page)).toHaveText('Weeks of play');

  await page.reload();
  await press(page, button(page, 'Start over'));
  await press(page, button(page, 'Start over'));
  await page.getByRole('textbox').fill('Lee');
  // Until there's a new one, the old one is still there.
  expect(await page.evaluate((key) => localStorage.getItem(key), GAME)).toContain('"Sam"');
  await press(page, button(page, 'That’s me'));
  await expect(title(page)).toHaveText(OPENING);
  await page.reload();
  await expect(button(page, 'Carry on, Lee')).toBeVisible();
});

test('a browser that saves nothing still plays, and says that it doesn’t', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new Error('Blocked');
      },
    });
  });
  const problems = await open(page, '?story=3&straight&pace=full&seed=1');
  await expect(page.getByText('This browser isn’t saving your game.')).toBeVisible();
  await goOn(page, 'Sit down');
  await expect(cash(page)).toHaveText('Cash $200');
  await press(page, button(page, 'Add $5'));
  await press(page, button(page, 'Deal'));
  await expect(cards(page)).not.toHaveCount(0);
  expect(problems).toEqual([]);
});

test('an old tab with the title never writes over a game that was begun since', async ({
  page,
  context,
}) => {
  await open(page, '?finished=10');
  await press(page, button(page, 'Pull up a chair'));
  await expect(page.getByRole('textbox')).toBeVisible();

  const player = playedTo({}, 6, (one) => one.playTo('montage'));
  const other = await context.newPage();
  await other.addInitScript(({ key, saved }) => localStorage.setItem(key, saved), {
    key: GAME,
    saved: player.memory.getItem(GAME)!,
  });
  await other.goto('?finished=10');
  await press(other, button(other, 'Carry on, Sam'));
  await expect(title(other)).toHaveText('Weeks of play');

  // In the first one the name is typed by now, and it still asks.
  await page.getByRole('textbox').fill('Lee');
  await press(page, button(page, 'That’s me'));
  await expect(title(page)).toHaveText('From the very beginning?');
  await expect(words(page)).toContainText('You’re at level 7 with $');
  await goOn(page, 'Keep my game');
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  // Whoever does want to start over has their name there already.
  await press(page, button(page, 'Start over'));
  await press(page, button(page, 'Start over'));
  await expect(page.getByRole('textbox')).toHaveValue('Lee');
  await press(page, button(page, 'That’s me'));
  await expect(title(page)).toHaveText(OPENING);
});

test('a browser that’s full plays on, says so at the table, and isn’t taken for another tab', async ({
  page,
}) => {
  const player = playedTo({}, 6, (one) => one.playTo('table'));
  await page.addInitScript(
    ({ key, saved }) => {
      localStorage.setItem(key, saved);
      Storage.prototype.setItem = () => {
        throw new DOMException('Full', 'QuotaExceededError');
      };
    },
    { key: GAME, saved: player.memory.getItem(GAME)! },
  );
  await open(page, '?finished=10');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(cash(page)).toHaveText('Cash $2,000');
  await expect(page.locator('.news')).toContainText('This browser isn’t saving your game.');
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await expect(cash(page)).toHaveText('Cash $1,975');
  // Leaving for the title doesn't lose it, as long as the page stays open.
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Leave, and carry on later'));
  await expect(page.locator('.title-note')).toContainText('This browser isn’t saving your game.');
  await press(page, button(page, 'Carry on, Sam'));
  await expect(cash(page)).toHaveText('Cash $1,975');
});

test('a game from a newer version isn’t written over by one that was open all along', async ({
  page,
}) => {
  await open(page, '?story=6&straight');
  await expect(title(page)).toHaveText('The true count');
  const memory = new Memory();
  new SaveSlot(memory, 'trial', 'later', [...UPGRADES, (game) => game]).take({ level: 7 });
  const newer = memory.getItem(TRIAL)!;
  // The title is there a moment before the page listens.
  await expect(async () => {
    await page.evaluate(
      ({ key, newer }) => {
        localStorage.setItem(key, newer);
        window.dispatchEvent(new StorageEvent('storage', { key }));
      },
      { key: TRIAL, newer },
    );
    await expect(title(page)).toHaveText('You’re playing somewhere else', { timeout: 500 });
  }).toPass();
  await goOn(page, 'Play here instead');
  await expect(page.getByText('Your game was saved by a newer version')).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), TRIAL)).toBe(newer);
});

test('a table that can’t be fetched says so, and nothing is lost', async ({ page, context }) => {
  const player = playedTo({}, 6, (one) => one.playToTable('play'));
  let gone = true;
  await context.route(/LevelTable/, (route) => (gone ? route.abort() : route.continue()));
  await page.addInitScript(
    ({ key, saved }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, saved);
    },
    { key: TRIAL, saved: player.memory.getItem(GAME)! },
  );
  await page.goto('?story=6&pace=full');
  await expect(title(page)).toHaveText('The table didn’t load');
  gone = false;
  await page.waitForTimeout(500);
  await press(page, button(page, 'Try again'));
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
});

test('the settings at a level switch off the pit boss for good, and start it over', async ({
  page,
}, info) => {
  const player = playedTo({}, 7, (one) =>
    one.playUntil(() => one.story.card.hands === 2 && one.isAt('bet')),
  );
  await openAt(page, player, '?story=7&straight&pace=full');
  await expect(page.locator('.pit')).toBeVisible();
  await press(page, button(page, 'Settings'));
  const dialog = page.getByRole('dialog');
  await expect(dialog).toContainText('Level 7: Judging the decks left');
  await screenshot(page, info, 'level-settings');
  const leaving = 'New: if you leave during a shoe, right answers from it don’t count.';
  await expect(dialog).toContainText(leaving);
  await page.getByRole('radiogroup', { name: 'Pit boss' }).getByLabel('Off').check();
  await expect(dialog).not.toContainText(leaving);
  await press(page, button(page, 'Done'));
  await expect(page.locator('.pit')).toHaveCount(0);
  await page.reload();
  await expect(cash(page)).toBeVisible();
  await expect(page.locator('.pit')).toHaveCount(0);

  await press(page, button(page, 'Settings'));
  // Neither of the two that lose something does it at once.
  await press(page, button(page, 'Begin again at level 7'));
  await expect(dialog).toContainText('You lose everything since then.');
  await press(page, button(page, 'No, play on'));
  await press(page, button(page, 'Start this level over'));
  await press(page, button(page, 'No, play on'));
  await press(page, button(page, 'Start this level over'));
  await press(page, button(page, 'Yes, start over'));
  await expect(page.locator('.screen-title')).toContainText('Level 7, try 2');
  await goOn(page, 'Sit down');
  await press(page, button(page, 'Settings'));
  await expect(dialog).toContainText('0 hands of at least 40');
  await expect(page.locator('.pit')).toHaveCount(0);
});

test('leaving a level for the title loses nothing', async ({ page }) => {
  const player = playedTo({}, 3, (one) =>
    one.playUntil(() => one.story.card.hands === 2 && one.isAt('bet')),
  );
  await openAt(page, player, '');
  await press(page, button(page, 'Carry on, Sam'));
  const has = await cash(page).innerText();
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Leave, and carry on later'));
  await press(page, button(page, 'Carry on, Sam'));
  await expect(cash(page)).toHaveText(has);
  await press(page, button(page, 'Settings'));
  await expect(page.getByRole('dialog')).toContainText('2 hands of at least 40');
});

test('a scene can come before a level, and goes on at the same line after closing the page', async ({
  page,
}) => {
  await open(page, '?story=6&straight&before=opening&motion=reduced');
  const line = page.locator('.scene-line');
  await expect(line).toBeVisible();
  const first = (await line.textContent())!;
  await page.waitForTimeout(500);
  await page.getByRole('main').click({ position: { x: 300, y: 150 } });
  await expect(line).not.toHaveText(first);
  const second = (await line.textContent())!;
  await page.reload();
  await expect(line).toHaveText(second);
  await press(page, button(page, /^Skip/));
  await expect(title(page)).toHaveText('The true count');
  await page.reload();
  await expect(title(page)).toHaveText('The true count');
  // It's only for the level that was asked for, and only the first time.
  const later = playedTo({ always: 99 }, 6, (one) => {
    one.playTo('report card');
    one.playTo('lesson');
  });
  await page.addInitScript(
    ([key, saved]) => localStorage.setItem(key!, saved!),
    [TRIAL, later.memory.getItem(GAME)!],
  );
  await page.goto('?story=6&straight&before=opening&motion=reduced');
  await expect(page.locator('.screen-title')).toContainText('Level 6, try 2');
  // Whoever has got further since then still begins again at the level they asked for.
  const further = playedTo({}, 6, (one) => {
    one.playTo('report card');
    one.playTo('lesson');
    one.playTo('table');
  });
  await page.addInitScript(
    ([key, saved]) => localStorage.setItem(key!, saved!),
    [TRIAL, further.memory.getItem(GAME)!],
  );
  await page.goto('?story=6&straight&before=opening&motion=reduced');
  await expect(title(page)).toHaveText('Level 7');
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Begin again at level 6'));
  await press(page, button(page, 'Yes, start over'));
  await expect(line).toHaveText(first);
});

test('a deck’s worth of cards that come again after a wrong count is there whole, on a desktop', async ({
  page,
}) => {
  const player = playedTo({}, 5, (one) =>
    one.playUntil(
      () => one.isAt('check') && [24, 25, 26].includes(one.sitting!.saved.count.seen.length),
    ),
  );
  await openAt(page, player, '?story=5&motion=reduced');
  await answerZero(page);
  await press(page, button(page, 'Show them all'));
  const again = page.locator('.again');
  await expect(again.locator('.again-last')).toBeVisible();
  // A phone has no room for that many, so there the last ones are in sight.
  await expect(again.locator('.again-last')).toBeInViewport({ ratio: 1 });
  if (isPhone(page)) return;
  for (const size of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(size);
    await expect
      .poll(() => again.evaluate((one) => [one.scrollTop, one.scrollHeight - one.clientHeight]))
      .toEqual([0, 0]);
    await expect(button(page, 'Next hand')).toBeInViewport({ ratio: 1 });
  }
});

test('the keys that scroll a page scroll its words, and nothing says “More below” once the end is there', async ({
  page,
}) => {
  await page.setViewportSize(isPhone(page) ? PHONES[2]! : { width: 1024, height: 768 });
  const player = playedTo({ always: 3 }, 4, (one) => one.playTo('report card'));
  await openAt(page, player, '?story=4&motion=reduced');
  const at = () => words(page).evaluate((one) => one.scrollTop);
  await expect(button(page, 'Try again')).toBeFocused();
  await expect(button(page, 'More below')).toBeVisible();
  await page.keyboard.press('PageDown');
  await expect.poll(at).toBeGreaterThan(20);
  await page.keyboard.press('Home');
  await expect.poll(at).toBe(0);
  await page.keyboard.press('End');
  await expect(button(page, 'More below')).toHaveCount(0);
  await expect(button(page, 'Try again')).toBeFocused();
  /** Scrolls until the last word is this far from the edge that it would go out of sight at. */
  const leave = (room: number) =>
    words(page).evaluate((one, room) => {
      const last = [...one.children].at(-2)!.getBoundingClientRect();
      one.scrollTop += last.bottom + room - one.getBoundingClientRect().bottom;
    }, room);
  await leave(-40);
  await expect(button(page, 'More below')).toBeVisible();
  // All of it can be read now, so whatever is below that is empty.
  await leave(4);
  await expect(button(page, 'More below')).toHaveCount(0);
});

test('every page around a level fits, scrolls when it has to, and has a way on that’s big enough', async ({
  page,
}) => {
  const sizes = isPhone(page)
    ? PHONES
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
      ];
  const worst: Robot = { neverRaises: true, neverDivides: true, chartAlone: true, always: 40 };
  const pages = [
    ['report card', 7],
    ['report card', 8],
    // The two with the most to say before a table.
    ['lesson', 7],
    ['lesson', 8],
  ] as const;
  for (const [name, level] of pages) {
    const player = playedTo(worst, level, (one) => one.playTo(name));
    await page.addInitScript(({ key, saved }) => localStorage.setItem(key, saved), {
      key: TRIAL,
      saved: player.memory.getItem(GAME)!,
    });
    await page.goto(`?story=${level}&straight&motion=reduced`);
    await expect(title(page)).toBeVisible();
    // Letters aren't equally wide on every kind of computer, so everything has to fit with some to spare.
    await page.addStyleTag({ content: '.screen * { letter-spacing: 0.02em !important }' });
    for (const size of sizes) {
      await page.setViewportSize(size);
      const more = button(page, 'More below');
      const next = page.locator('.screen-next .key');
      const box = (await next.boundingBox())!;
      expect([name, size.width, box.height >= 44, box.y + box.height <= size.height]).toEqual([
        name,
        size.width,
        true,
        true,
      ]);
      // Nothing is cut off at the side, and nothing in the heading is out of sight.
      const cutOff = await page
        .locator('.screen-title, .screen-words, .grades li')
        .evaluateAll((places: Element[]) =>
          places
            .filter(
              (place) =>
                place.scrollWidth > place.clientWidth + 1 ||
                (!place.matches('.screen-words') && place.scrollHeight > place.clientHeight + 1),
            )
            .map((place) => place.getAttribute('class')),
        );
      expect([name, size.width, ...cutOff]).toEqual([name, size.width]);
      // As long as there's more, something says so, and it gets there.
      const last = words(page).locator('section').last();
      if (await last.evaluate((end) => end.getBoundingClientRect().bottom > innerHeight)) {
        await expect(more).toBeVisible();
        // It isn't only the button that gets there.
        await wheel(page, words(page), 40);
        await expect
          .poll(() => words(page).evaluate((place) => place.scrollTop), { timeout: 3_000 })
          .toBeGreaterThan(0);
      }
      await expect(async () => {
        // Without a limit, a click waits for a button that has just gone.
        if (await more.isVisible()) await more.click({ timeout: 500 });
        await expect(more).toHaveCount(0, { timeout: 200 });
        // All that's left then is the empty edge below it. Right after the window has changed, a slow
        // computer hasn't put the button there yet, so it not being there isn't enough.
        const left = await words(page).evaluate(
          (place) => place.scrollHeight - place.clientHeight - place.scrollTop,
        );
        expect(left).toBeLessThan(40);
      }).toPass({ timeout: 25_000 });
      await words(page).evaluate((place) => place.scrollTo(0, 0));
    }
  }
});

test('a phone held upright is asked to turn, between the tables too', async ({ page }) => {
  await open(page, '?story=6&straight');
  await expect(title(page)).toBeVisible();
  await expect(page.getByText('Turn your phone sideways')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('Turn your phone sideways')).toBeVisible();
  // Nothing under it can be pressed by accident.
  await page.waitForTimeout(500);
  await page.keyboard.press('Enter');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(title(page)).toHaveText('The true count');
});
