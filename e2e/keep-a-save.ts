/**
 * node e2e/keep-a-save.ts
 *
 * Plays the real page for a while and keeps what it saved, in src/ui/levels/testing/saves/, so that
 * later versions can prove that they still load it. Run it once for each version of what's saved,
 * when that version is finished. It never touches the saves of earlier versions.
 */
import { chromium, type Page } from '@playwright/test';
import { existsSync, writeFileSync } from 'node:fs';
import { build, preview } from 'vite';
import { UPGRADES } from '../src/progress/save.ts';
import { hurry } from './at-a-table.ts';

const SITE = 'reports/saves-site';
const FOLDER = 'src/ui/levels/testing/saves';
const version = UPGRADES.length + 1;

process.env.BASE_PATH = '/the-long-count/';
await build({ logLevel: 'warn', build: { outDir: SITE, emptyOutDir: true } });
const server = await preview({ build: { outDir: SITE }, preview: { port: 0 } });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.addInitScript(hurry, 4);
await page.goto(`${server.resolvedUrls!.local[0]!}?story=8&seed=1964&pace=full&motion=reduced`);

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
  const text = await page.evaluate(() => localStorage.getItem('the-long-count.trial'));
  writeFileSync(file, text!);
  console.log(`${file}, ${text!.length} letters`);
};

// A press right after a page has turned up doesn't count.
await page.waitForTimeout(500);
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
