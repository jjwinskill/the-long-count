/**
 * node e2e/keep-the-release.ts <name>
 *
 * Plays the real page and keeps everything that it leaves in the browser, at the moments where
 * people are likely to stop: the Story, Free Play, the settings and the volumes together, as they
 * are for somebody who has played this version. They go to src/ui/testing/releases/<name>/, and
 * later versions have to open every one of them. Run it once for each release on joshua.win, with a
 * new name, and never change what an earlier one left.
 *
 * A robot plays up to each moment, and the page then opens the game, plays on and saves it.
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { build, preview } from 'vite';
import { FINISHED_LEVEL } from '../src/progress/levels.ts';
import { Player, type Robot } from '../src/ui/levels/testing/robot.ts';
import { hurry } from './at-a-table.ts';
import { countDown } from './at-the-clock.ts';

const [, , name] = process.argv;
if (!name) throw new Error('Give the release a name, such as first-release.');
const folder = `src/ui/testing/releases/${name}`;
if (existsSync(folder)) throw new Error(`${folder} is there already, and nobody may change it.`);

const SITE = 'reports/releases-site';
const GAME = 'the-long-count.game';
process.env.BASE_PATH = '/skill/the-long-count/';
await build({ logLevel: 'warn', build: { outDir: SITE, emptyOutDir: true } });
const server = await preview({ build: { outDir: SITE }, preview: { port: 0 } });
const browser = await chromium.launch();
const address = server.resolvedUrls!.local[0]!;

const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
/** A press right after a button has turned up doesn't count. */
const press = async (page: Page, name: string | RegExp) => {
  await button(page, name).first().waitFor();
  await page.waitForTimeout(500);
  await button(page, name).first().click();
};
const pick = (page: Page, name: string, choice: string) =>
  page.getByRole('radiogroup', { name, exact: true }).getByLabel(choice, { exact: true }).check();

/** Somebody's browser at a moment of the Story, with a robot's game in it. */
async function at(robot: Robot, level: number, until: (player: Player) => void): Promise<Page> {
  const player = new Player(robot, level, 1964);
  until(player);
  const page = await opened();
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [GAME, player.memory.getItem(GAME)!],
  );
  await page.reload();
  await press(page, 'Carry on, Sam');
  return page;
}

/** A browser that nobody has been in yet. */
async function opened(): Promise<Page> {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  context.setDefaultTimeout(10_000);
  const page = await context.newPage();
  await page.addInitScript(hurry, 3);
  // Nobody has to tap for every card, and nothing about that is kept.
  await page.goto(`${address}?pace=full`);
  await page.getByRole('heading', { name: 'The Long Count' }).waitFor();
  return page;
}

const kept: Record<string, Record<string, string>> = {};
async function keep(page: Page, moment: string): Promise<void> {
  kept[moment] = await page.evaluate(() => ({ ...localStorage }));
  await page.context().close();
}

/** Deals a hand, and says whether there's anything to decide in it. A blackjack is over at once. */
const inAHand = async (page: Page, chip: string | RegExp): Promise<boolean> => {
  await press(page, chip);
  await press(page, 'Deal');
  await page.locator('.key-stand[aria-disabled="false"], .key-decline, .check').first().waitFor();
  return !(await page.locator('.check').isVisible());
};

// Somebody new, in the middle of their first lesson.
const first = async () => {
  const page = await opened();
  await press(page, 'Pull up a chair');
  await page.getByRole('textbox').fill('Sam');
  await press(page, 'That’s me');
  await press(page, /^Skip/);
  await press(page, 'Teach me');
  await page.locator('.lesson-says').waitFor();
  await page.locator('.key-stand[aria-disabled="false"]').click();
  await press(page, 'Next');
  await page.waitForTimeout(500);
  await keep(page, 'in-the-first-lesson');
};
// At Earl's table with matchsticks, in a hand.
const kitchen = async () => {
  const page = await at({}, 2, (player) => {
    player.playUntil(() => player.story.card.hands >= 15 && player.isAt('bet'));
  });
  await inAHand(page, /^Add 5 /);
  await keep(page, 'in-a-hand-in-the-kitchen');
};
// Broke at the club, in the middle of what Earl has to say.
const broke = async () => {
  const page = await at({ allIn: true }, 3, (player) => player.playToTable('broke'));
  await page.locator('.scene-line').waitFor();
  await page.waitForTimeout(500);
  await button(page, /^Next/).click();
  await page.waitForTimeout(500);
  await keep(page, 'out-of-money-at-the-club');
};
// The second try at a level, with help that has come back and money that's owed.
const again = async () => {
  const page = await at({ always: 3, allIn: true }, 4, (player) => {
    player.playTo('report card');
  });
  await press(page, 'Try again');
  await page.locator('.lesson-says').waitFor();
  await press(page, 'Skip this lesson');
  await press(page, 'Sit down');
  await inAHand(page, 'Add $5');
  await keep(page, 'a-second-try-at-level-4');
};
// The last night, with a wrong answer just given.
const wrong = async () => {
  const page = await at({}, 5, (player) => {
    player.playUntil(() => player.story.card.hands >= 20 && player.isAt('check'));
  });
  await page.getByRole('textbox').fill('19');
  await press(page, /^That’s it/);
  await page.waitForTimeout(300);
  await keep(page, 'a-wrong-count-at-level-5');
};
// In the middle of what Lorraine has to say about Gus, with one of the levers just pulled.
const gus = async () => {
  const page = await at({}, 7, (player) => {
    for (let parts = 0; parts < 3; parts++) player.through.finishPart(parts);
  });
  await page.locator('.lesson-says').waitFor();
  await press(page, '$50');
  await press(page, 'Next');
  await press(page, 'Next');
  await press(page, /^Tip/);
  await page.waitForTimeout(500);
  await keep(page, 'in-a-lesson-about-gus');
};
// At his table, asked how many decks are left.
const tray = async () => {
  const page = await at({}, 7, (player) => {
    player.playUntil(() => {
      const check = player.sitting?.view.check;
      const isLate = player.story.card.hands > 20;
      return player.isAt('check') && check?.question === 'decks left' && isLate;
    });
  });
  await page.locator('.check').waitFor();
  await page.waitForTimeout(300);
  await keep(page, 'asked-for-the-decks-at-level-7');
};
// The second try at the plays that go by the count, in a hand, with the play advice there again.
const eight = async () => {
  const page = await at({ chartAlone: true }, 8, (player) => {
    player.playTo('report card');
  });
  await press(page, 'Try again');
  for (let lessons = 0; lessons < 4; lessons++) {
    await page.locator('.lesson-says').waitFor();
    await press(page, 'Skip this lesson');
  }
  await press(page, 'Sit down');
  while (!(await inAHand(page, 'Add $25'))) {
    await page.getByRole('textbox').fill('0');
    await press(page, /^That’s it/);
    await press(page, /^(Show them all|Next hand)$/);
  }
  await keep(page, 'a-second-try-at-level-8');
};
// On the way out of Reno, in the middle of the scene.
const shownOut = async () => {
  const page = await at({}, 8, (player) => {
    player.playTo('report card');
  });
  await press(page, 'Go on');
  for (let lines = 0; lines < 3; lines++) await press(page, /^Next/);
  await page.waitForTimeout(500);
  await keep(page, 'shown-out-of-reno');
};
// Everything played that there is, a deck counted down and an evening of Free Play since, and every
// setting changed.
const waiting = async () => {
  const page = await at({}, FINISHED_LEVEL, (player) => {
    player.playTo('report card');
  });
  await press(page, 'Go on');
  await press(page, /^Skip/);
  await press(page, 'Go on');
  await press(page, 'To the title');
  await press(page, /^One deck/);
  await countDown(page);
  await press(page, 'To the title');
  await press(page, 'Free Play');
  await pick(page, 'House rules', 'My own');
  await pick(page, 'Blackjack pays', '6 to 5');
  await pick(page, 'Decks', '6');
  await pick(page, 'Other players', '3');
  await pick(page, 'Running count', 'Off');
  await pick(page, 'Count checks', 'Every hand');
  await press(page, 'Sit down');
  /** Turns down whatever can still be decided, and gives the wrong count more often than not. */
  const playOn = async () => {
    while (!(await page.locator('.check').isVisible())) {
      for (const no of ['.key-decline', '.key-stand[aria-disabled="false"]']) {
        await page
          .locator(no)
          .click({ timeout: 100 })
          .catch(() => {});
      }
    }
    await page.getByRole('textbox').fill('1');
    await press(page, /^That’s it/);
    // After a right answer it goes on by itself.
    while (!(await page.locator('.key-chip').first().isVisible())) {
      await button(page, /^(Show them all|Next hand)$/)
        .click({ timeout: 100 })
        .catch(() => {});
    }
  };
  for (let hands = 0; hands < 6; hands++) {
    await inAHand(page, /^Add \$25/);
    await playOn();
  }
  while (!(await inAHand(page, /^Add \$100/))) await playOn();
  await press(page, 'Settings');
  await pick(page, 'Pit boss', 'Off');
  await pick(page, 'Virgil', 'Quiet');
  await pick(page, 'Reduce motion', 'On');
  await pick(page, 'Dealing speed', 'Brisk');
  await pick(page, 'Story dealer', 'One speed');
  await page.getByLabel('Mute everything').check();
  await page.getByRole('slider', { name: 'Music' }).fill('3');
  await page.waitForTimeout(300);
  await keep(page, 'waiting-for-the-next-town');
};
await Promise.all([first(), kitchen(), broke(), again(), wrong()]);
await Promise.all([gus(), tray(), eight(), shownOut()]);
// By itself, because a deck against the clock can't wait for a busy computer.
await waiting();
await browser.close();
await server.close();

mkdirSync(folder, { recursive: true });
for (const [moment, all] of Object.entries(kept).toSorted()) {
  writeFileSync(`${folder}/${moment}.json`, `${JSON.stringify(all, null, 2)}\n`);
  console.log(`${moment}: ${Object.keys(all).join(', ')}`);
}
