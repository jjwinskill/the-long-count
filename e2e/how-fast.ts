import { chromium, type Page } from '@playwright/test';
import { bestPlay } from '../src/counting/strategy.ts';
import type { Game } from '../src/ui/levels/playthrough.ts';
import { TRIAL } from './in-a-level.ts';

/**
 * How long a level takes, and how long somebody waits from "Deal" to their first decision. It plays
 * the real page at its real speed, with pauses like a person's, and gets everything right. A whole
 * level takes as long as it takes: about a quarter of an hour. Several seeds go side by side.
 *
 *   node e2e/how-fast.ts http://localhost:4173/the-long-count/ 4 --seeds 1,2,3 --hands 12 --own-speed
 */
const [address, level = '4', ...rest] = process.argv.slice(2);
if (!address) throw new Error('Where is the page? Give the address of a built one.');
const option = (name: string) => {
  const at = rest.indexOf(`--${name}`);
  return at < 0 ? null : (rest[at + 1] ?? '');
};
const seeds = (option('seeds') ?? '1').split(',');
const most = Number(option('hands') ?? Infinity);
const staysSlow = rest.includes('--own-speed');

/** What a person takes for each of these, in milliseconds. A right answer goes away by itself. */
const THINKS = { bet: 900, deal: 600, play: 2_000, insurance: 1_500, count: 3_000, enter: 1_200 };

interface Hand {
  pace: string;
  /** Until the first decision. Null for a hand without one, such as a blackjack. */
  waited: number | null;
  took: number;
}

const browser = await chromium.launch();
const all = await Promise.all(seeds.map(play));
await browser.close();
for (const { seed, hands, took, isOver } of all) {
  const many = hands.length;
  console.log(
    `\nSeed ${seed}: ${many} hands in ${minutes(took)}, ${isOver ? 'to the end' : 'not to the end'}`,
  );
  for (const pace of ['slow', 'medium', 'brisk', 'full']) {
    const at = hands.filter((hand) => hand.pace === pace);
    const waits = at.flatMap(({ waited }) => waited ?? []).toSorted((a, b) => a - b);
    if (at.length === 0) continue;
    const mean = (of: number[]) => of.reduce((sum, one) => sum + one, 0) / of.length / 1_000;
    console.log(
      `  ${pace}: ${at.length} hands, ${mean(at.map((hand) => hand.took)).toFixed(1)} s each. ` +
        `First decision after ${mean(waits).toFixed(1)} s on average, ` +
        `${(waits[0]! / 1_000).toFixed(1)} to ${(waits.at(-1)! / 1_000).toFixed(1)}`,
    );
  }
}

function minutes(milliseconds: number): string {
  return `${(milliseconds / 60_000).toFixed(1)} minutes`;
}

async function play(seed: string) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.addInitScript((speedsUp) => {
    localStorage.setItem('the-long-count.settings', JSON.stringify({ version: 1, speedsUp }));
  }, !staysSlow);
  await page.goto(`${address}?story=${level}&straight&seed=${seed}`);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: 'Sit down' }).click();
  await page.locator('.key-chip').first().waitFor();
  const began = Date.now();
  const hands: Hand[] = [];
  let dealt = 0;
  let waited: number | null = null;
  const pace = () => page.locator('.game').getAttribute('data-pace');
  let at = (await pace())!;
  const done = () => {
    if (dealt > 0) hands.push({ pace: at, waited, took: Date.now() - dealt });
  };
  for (;;) {
    const step = await stepOf(page);
    switch (step) {
      case 'over':
        done();
        await context.close();
        return { seed, hands, took: Date.now() - began, isOver: true };
      case 'bet': {
        done();
        dealt = 0;
        if (hands.length >= most) {
          await context.close();
          return { seed, hands, took: Date.now() - began, isOver: false };
        }
        await page.waitForTimeout(THINKS.bet);
        await page.locator('.key-chip').first().click();
        await page.waitForTimeout(THINKS.deal);
        at = (await pace())!;
        await page.locator('.key-deal').click();
        dealt = Date.now();
        waited = null;
        break;
      }
      case 'play':
      case 'insurance': {
        waited ??= Date.now() - dealt;
        await page.waitForTimeout(THINKS[step]);
        const { table } = (await saved(page)).seat!.sitting;
        const play = step === 'insurance' ? 'decline' : bestPlay(table, null);
        await page.locator(`.key-${play}`).click();
        break;
      }
      case 'check':
        await page.waitForTimeout(THINKS.count);
        await page
          .getByRole('textbox')
          .fill(String((await saved(page)).seat!.sitting.count.running));
        await page.waitForTimeout(THINKS.enter);
        await page.keyboard.press('Enter');
        break;
      default:
        await page.waitForTimeout(40);
    }
  }
}

function stepOf(page: Page) {
  return page.evaluate(() => {
    const has = (what: string) => document.querySelector(what) !== null;
    if (has('.leaving')) return 'over';
    if (has('.verdict p')) return 'verdict';
    if (has('.check')) return 'check';
    if (has('.key-hit[aria-disabled="false"]')) return 'play';
    if (has('.key-decline')) return 'insurance';
    return has('.key-chip') ? 'bet' : 'watch';
  });
}

async function saved(page: Page): Promise<Game> {
  const text = await page.evaluate((key) => localStorage.getItem(key)!, TRIAL);
  return JSON.parse(text.split('\n')[1]!) as Game;
}
