import { chromium, type Page } from '@playwright/test';
import { bestBet } from '../src/counting/bets.ts';
import { bestPlay, shouldInsure } from '../src/counting/strategy.ts';
import { cardsLeft, decksLeft, trueCount } from '../src/counting/true-count.ts';
import { findLevel } from '../src/progress/levels.ts';
import { CHIPS } from '../src/table/chips.ts';
import { PLAYER } from '../src/ui/game/sitting.ts';
import { chipsToBetWith } from '../src/ui/game/wording.ts';
import type { Game } from '../src/ui/levels/playthrough.ts';
import { THINKS } from './a-persons-pace.ts';
import { TRIAL } from './in-a-level.ts';

/**
 * How long a level takes, and how long somebody waits from "Deal" to their first decision. It plays
 * the real page at its real speed, with pauses like a person's, and gets everything right: the
 * counts, the bets and the plays. Where a pit boss watches, it reads what he does whenever that
 * changes, and does something about him once he's at the table. A whole level takes as long as it
 * takes: about a quarter of an hour. Several seeds go side by side.
 *
 *   node e2e/how-fast.ts http://localhost:4173/the-long-count/ 4 --seeds 1,2,3 --hands 12 --own-speed
 *
 * `--careful` never more than doubles a bet, and `--unwatched` switches the pit boss off.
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
const isCareful = rest.includes('--careful');
const isWatched = !rest.includes('--unwatched');
const { betTable, playsBy, watched } = findLevel(Number(level));

interface Hand {
  pace: string;
  /** Until the first decision. Null for a hand without one, such as a blackjack. */
  waited: number | null;
  took: number;
}

const browser = await chromium.launch();
const all = await Promise.all(seeds.map(play));
await browser.close();
for (const { seed, hands, took, isOver, spent, levers, checks, tables } of all) {
  const many = hands.length;
  console.log(
    `\nSeed ${seed}: ${many} hands in ${minutes(took)}, ${isOver ? 'to the end' : 'not to the end'}`,
  );
  console.log(
    `  ${checks} count checks, ${tables} tables, levers: ${levers.length > 0 ? levers.join(', ') : 'none'}`,
  );
  console.log(
    `  Of that, ${Object.entries(spent)
      .map(([on, ms]) => `${on} ${minutes(ms)}`)
      .join(', ')}`,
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
  await page.addInitScript(
    (settings) => localStorage.setItem('the-long-count.settings', JSON.stringify(settings)),
    { version: 1, speedsUp: !staysSlow, heat: isWatched },
  );
  await page.goto(`${address}?story=${level}&straight&seed=${seed}`);
  await page.waitForTimeout(1_000);
  await page.getByRole('button', { name: 'Sit down' }).click();
  await page.locator('.key-chip').first().waitFor();
  const began = Date.now();
  const hands: Hand[] = [];
  const levers: string[] = [];
  /** What the player's own time goes on. The rest is the dealer's. */
  const spent = { bets: 0, plays: 0, counts: 0, 'the pit boss': 0 };
  let [dealt, checks, tables] = [0, 0, 1];
  let waited: number | null = null;
  let seen = '';
  const pace = () => page.locator('.game').getAttribute('data-pace');
  let at = (await pace())!;
  const think = async (on: keyof typeof spent, milliseconds: number) => {
    spent[on] += milliseconds;
    await page.waitForTimeout(milliseconds);
  };
  const done = () => {
    if (dealt > 0) hands.push({ pace: at, waited, took: Date.now() - dealt });
    dealt = 0;
  };
  const end = async (isOver: boolean) => {
    const took = Date.now() - began;
    await context.close();
    return { seed, hands, took, isOver, spent, levers, checks, tables };
  };
  /** Looks at the pit boss if he has done something, and does something about him if it's time. */
  const mindThePit = async () => {
    const words = await page
      .locator('.pit-words')
      .innerText({ timeout: 500 })
      .catch(() => '');
    if (words !== seen) await think('the pit boss', THINKS.pit);
    seen = words;
    const stage = await page.locator('.pit-picture').getAttribute('data-stage');
    if (stage !== 'at-the-table' && stage !== 'on-the-phone') return;
    // The quickest first. Each wears off, so they take turns, and walking away is for the end.
    for (const lever of ['tip', 'drink', 'sit-out', 'walk-away']) {
      const key = page.locator(`.key-${lever}[aria-disabled="false"]`);
      if (levers.slice(-2).includes(lever) || (await key.count()) === 0) continue;
      await think('the pit boss', THINKS.lever);
      await key.click();
      levers.push(lever);
      return;
    }
  };
  let last = 0;
  for (;;) {
    const step = await stepOf(page);
    switch (step) {
      case 'over': {
        done();
        const next = page.locator('.leaving').getByRole('button').first();
        if ((await next.innerText()).includes('See how you did')) return end(true);
        // Another table, with the same level going on.
        await page.waitForTimeout(THINKS.leave);
        await next.click();
        await page.locator('.key-chip').first().waitFor();
        [tables, last, seen] = [tables + 1, 0, ''];
        break;
      }
      case 'bet': {
        done();
        if (hands.length >= most) return end(false);
        if (watched && isWatched) {
          await mindThePit();
          if ((await stepOf(page)) !== 'bet') break;
        }
        const { table, count } = (await saved(page)).seat!.sitting;
        const byTrue = betTable.by === 'true';
        await think('bets', THINKS.bet + (byTrue ? THINKS.divide : 0));
        // Before bets are graded, everybody makes the smallest one.
        const wish =
          findLevel(Number(level)).passMarks.bets === null
            ? table.smallestBet
            : bestBet(table, PLAYER, count.running, betTable);
        const bet = isCareful && last > 0 ? Math.min(wish, 2 * last) : wish;
        const chips = chipsToBetWith(CHIPS, table.smallestBet, 4);
        let left = bet;
        while (left > 0) {
          const index = chips.findLastIndex((chip) => chip <= left);
          await page.locator('.key-chip').nth(index).click();
          left -= left === bet ? Math.max(chips[index]!, table.smallestBet) : chips[index]!;
          await think('bets', THINKS.chip);
        }
        last = bet;
        await think('bets', THINKS.deal);
        at = (await pace())!;
        await page.locator('.key-deal').click();
        dealt = Date.now();
        waited = null;
        break;
      }
      case 'play':
      case 'insurance': {
        waited ??= Date.now() - dealt;
        const { table, count } = (await saved(page)).seat!.sitting;
        const now = playsBy === 'chart' ? null : trueCount(count.running, count.cardsLeft);
        await think('plays', THINKS[step]);
        // The count only matters for a few hands, and then there's something to work out first.
        const byChart = step === 'insurance' ? 'decline' : bestPlay(table, null);
        const play =
          step === 'insurance'
            ? shouldInsure(table, now)
              ? 'insure'
              : 'decline'
            : bestPlay(table, now);
        if (play !== byChart) await think('plays', THINKS.divide);
        await page.locator(`.key-${play}`).click();
        break;
      }
      case 'check': {
        const { table, count, check } = (await saved(page)).seat!.sitting;
        const { inShoe } = cardsLeft(table);
        const right = {
          'running count': count.running,
          'true count': trueCount(count.running, inShoe),
          'decks left': decksLeft(inShoe),
        }[check!.question];
        checks += 1;
        await think('counts', THINKS.count);
        await page.getByRole('textbox').fill(String(right));
        await think('counts', THINKS.enter);
        await page.keyboard.press('Enter');
        break;
      }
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
