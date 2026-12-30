/**
 * node e2e/keep-a-save.ts              the Story
 * node e2e/keep-a-save.ts free-play    Free Play
 *
 * Plays the real page for a while and keeps what it saved, in a folder called `testing/saves`, so
 * that later versions can prove that they still load it. The Story's is in src/ui/levels/ and Free
 * Play's in src/ui/free-play/. Run it once for each version of what's saved, when that version is
 * finished. It never touches the saves of earlier versions.
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { build, preview } from 'vite';
import { FREE_PLAY_UPGRADES } from '../src/progress/free-play.ts';
import { UPGRADES } from '../src/progress/save.ts';
import { hurry } from './at-a-table.ts';

const SITE = 'reports/saves-site';
const isFree = process.argv.includes('free-play');
const FOLDER = `src/ui/${isFree ? 'free-play' : 'levels'}/testing/saves`;
const PLACE = `the-long-count.${isFree ? 'free-play' : 'trial'}`;
const version = (isFree ? FREE_PLAY_UPGRADES : UPGRADES).length + 1;
/** Level 8, or a table where as much can happen. */
const START = isFree ? 'free-play' : 'story=8';

process.env.BASE_PATH = '/the-long-count/';
await build({ logLevel: 'warn', build: { outDir: SITE, emptyOutDir: true } });
const server = await preview({ build: { outDir: SITE }, preview: { port: 0 } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(hurry, 4);
await page.goto(`${server.resolvedUrls!.local[0]!}?${START}&seed=1964&pace=full&motion=reduced`);

const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
/** All in one look, because anything can have gone by the time of the next one. */
const step = (page: Page) =>
  page.evaluate(() => {
    if (document.querySelector('.check')) return 'check';
    if (document.querySelector('.key-stand[aria-disabled="false"]')) return 'play';
    if (document.querySelector('.key-decline')) return 'insurance';
    return document.querySelector('.key-deal') ? 'bet' : 'wait';
  });
const keep = async (name: string) => {
  const file = `${FOLDER}/version-${version}-${name}.txt`;
  if (existsSync(file) && !process.argv.includes('--again')) {
    throw new Error(
      `${file} is there already. If nobody has played this version yet, add --again.`,
    );
  }
  const text = await page.evaluate((place) => localStorage.getItem(place), PLACE);
  mkdirSync(FOLDER, { recursive: true });
  writeFileSync(file, text!);
  console.log(`${file}, ${text!.length} letters`);
};

// A press right after a page has turned up doesn't count.
await page.waitForTimeout(500);
if (isFree) {
  // Rules of their own, with 6 to 5, and somebody who's asked for the count after every hand.
  const pick = (name: string, choice: string) =>
    page.getByRole('radiogroup', { name }).getByLabel(choice, { exact: true }).check();
  await pick('House rules', 'My own');
  await pick('Blackjack pays', '6 to 5');
  await pick('Decks', '2');
  await pick('Ask me for the count', 'Every hand');
}
await button('Sit down').click();
let hands = 0;
let inTheAir = false;
let checked = false;
for (let turn = 0; turn < 4_000 && !(inTheAir && checked); turn++) {
  await page.waitForTimeout(60);
  switch (await step(page)) {
    case 'bet':
      if (hands === 2) await button(/^Drink/).click();
      // From the smallest bet to far more and back, so that somebody notices.
      await button(hands % 2 ? /^Add \$500/ : /^Add \$25/).click();
      await button('Deal').click();
      hands += 1;
      if (hands < 4 || inTheAir) break;
      // The drink has brought somebody who talks, and half of the cards are out.
      await page.waitForTimeout(900);
      await keep('in-a-hand');
      inTheAir = true;
      break;
    case 'play':
      await button('Stand').click();
      break;
    case 'insurance':
      await button('No insurance').click();
      break;
    case 'check': {
      await page.getByRole('textbox').fill('17');
      await button(/^That’s it/).click();
      if (hands > 4 && !checked) {
        await keep('after-a-wrong-count');
        checked = true;
      }
      await page.waitForTimeout(200);
      await button('Show them all').or(button('Next hand')).click();
      await page.waitForTimeout(200);
      if (await button('Next hand').isVisible()) await button('Next hand').click();
      break;
    }
    case 'wait':
      break;
  }
}
await browser.close();
await server.close();
