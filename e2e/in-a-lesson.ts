import { expect, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import { betForCount } from '../src/counting/bets.ts';
import { hiLoValue } from '../src/counting/hi-lo.ts';
import { cardsLeft, decksLeft, trueCount } from '../src/counting/true-count.ts';
import type { Rank } from '../src/engine/card.ts';
import type { Lever } from '../src/heat/heat.ts';
import { findLevel } from '../src/progress/levels.ts';
import { LEVER_NAMES } from '../src/ui/game/pit-words.ts';
import { StandIn } from '../src/ui/game/stand-in.ts';
import { Lesson } from '../src/ui/lessons/lesson.ts';
import type { LessonScript } from '../src/ui/lessons/script.ts';
import { tableFor } from '../src/ui/lessons/table-for.ts';
import { signed } from '../src/table/words.ts';
import { answerText, decksText } from '../src/ui/game/wording.ts';
import { button, cards, isPhone } from './at-a-table.ts';

/** What the browser tests that go through a lesson share. */

/** Every lesson there is, in no order that matters. */
export const LESSONS = new Map<string, LessonScript>();
for (const file of readdirSync('src/ui/lessons/scripts').sort()) {
  const { default: script } = (await import(`../src/ui/lessons/scripts/${file}`)) as {
    default: LessonScript;
  };
  LESSONS.set(file.replace(/\.ts$/, ''), script);
}

export const words = (page: Page) => page.locator('.lesson-says');
export const title = (page: Page) => page.getByRole('heading', { level: 1 });
export const moves = (page: Page) => page.getByRole('group', { name: 'Your move' });
/** Anything that an answer can be given with: a button, or the box to type a count in. */
export const toAnswer = (page: Page) =>
  moves(page)
    .locator('button[aria-disabled="false"], input')
    .or(page.locator('.levers button[aria-disabled="false"]'));
/** The buttons that can be pressed now. */
export const ready = (page: Page) => moves(page).locator('button[aria-disabled="false"]');

/** A finger on a button, or the key that's written on it. Never the mouse. */
export async function give(page: Page, name: string): Promise<void> {
  const one = button(page, name);
  await expect(one).toHaveAttribute('aria-disabled', 'false');
  if (isPhone(page)) {
    // A quick second tap in the same place isn't taken for the button that has come there since.
    await page.waitForTimeout(220);
    await one.tap();
    return;
  }
  const key = await one.getAttribute('aria-keyshortcuts');
  await page.keyboard.press(key === 'Plus' ? '+' : key!);
}

/** One of the levers, in its own place. Its name begins with the word that's on it. */
export async function giveLever(page: Page, lever: Lever): Promise<void> {
  const one = button(page, new RegExp(`^${LEVER_NAMES[lever]}`));
  await expect(one).toHaveAttribute('aria-disabled', 'false');
  if (isPhone(page)) {
    await page.waitForTimeout(220);
    await one.tap();
  } else await page.keyboard.press((await one.getAttribute('aria-keyshortcuts'))!);
}

export const PLAY_NAMES = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' } as const;

/**
 * What's right in a step, from the same code as the page: the count, the bet, and what has to be
 * there to answer by. `shown` is null for a count that the player has to know, and `count` is the
 * true count wherever there are decks to divide by.
 */
function rightAt(script: LessonScript, at: number) {
  const isInReno = script.motel || script.steps.some(({ pit }) => pit);
  const level = tableFor(script, findLevel(isInReno ? 7 : 5));
  const stage = new StandIn('full');
  const nothing = () => {};
  const lesson = new Lesson(script, stage, { level, from: at, onMove: nothing, onDone: nothing });
  stage.skip();
  const {
    running: shown,
    bets,
    decks,
    trueCount: byCount,
    countPlays,
    trayMarks,
    pit,
  } = lesson.view;
  const running = shown ?? lesson.running;
  const { inShoe } = cardsLeft(lesson.table);
  // By the decks that are shown, or else by what's in the tray.
  const divided = trueCount(running, decks ? decks.left * 52 : inShoe);
  const byTrue =
    decks !== null || (script.steps[at]!.ask !== 'count' && level.betTable.by === 'true');
  const count = byTrue ? divided : running;
  const bet = betForCount(level.betTable, count, level.smallestBet);
  const left = decksLeft(inShoe);
  const chip = level.smallestBet;
  return { count, bet, chip, left, shown, bets, decks, byCount, countPlays, trayMarks, pit };
}

/** The count, the decks and the bets to go by are on the page, right, exactly when they should be. */
async function seesWhatToGoBy(page: Page, script: LessonScript, at: number): Promise<void> {
  const { shown, bets, decks, byCount, countPlays, trayMarks, pit } = rightAt(script, at);
  const count = page.locator('.plate-running-count');
  await expect(count).toHaveText(shown === null ? [] : [`Running count ${signed(shown)}`]);
  const rows = page.getByRole('list', { name: 'What to bet at each count' }).getByRole('listitem');
  await expect(rows).toHaveText((bets ?? []).map((one) => `${one.count} ${one.bet}`));
  const left = decks?.left ?? 0;
  const pictures = page.locator('.lesson-deck');
  await expect(pictures).toHaveCount(Math.ceil(left));
  const share = decks?.share == null ? '' : `, ${signed(decks.share)} for each`;
  await expect(page.locator('.lesson-decks p')).toHaveText(
    decks ? [`${decksText(left)} left${share}`] : [],
  );
  const truly = page.locator('.plate-true-count');
  await expect(truly).toHaveText(byCount === null ? [] : [`True count ${signed(byCount)}`]);
  const plays = page
    .getByRole('list', { name: 'The true count each play begins at' })
    .getByRole('listitem');
  await expect(plays).toHaveText((countPlays ?? []).map(({ hand, from }) => `${hand} ${from}`));
  const marks = page.locator('.tray-marks li');
  await expect(marks).toHaveCount(trayMarks?.length ?? 0);
  await expect(page.locator('.pit-words')).toHaveText(pit ? [pit.words] : []);
  for (const all of [count, truly, rows, plays, pictures]) {
    for (const one of await all.all()) await expect(one).toBeVisible();
  }
}

/** Gives a number on the strip or in the box, the way it's done at the table. Decks come in halves. */
export async function giveCount(page: Page, count: number, step = 1): Promise<void> {
  if (isPhone(page)) {
    const by = button(page, count > 0 ? 'Higher' : 'Lower');
    await expect(page.getByRole('slider')).toBeVisible();
    for (let steps = 0; steps < Math.abs(count) / step; steps++) await by.tap();
    const text = step < 1 ? answerText('decks left', count) : signed(count);
    await button(page, `That’s it: ${text}`).tap();
    return;
  }
  await expect(page.getByRole('textbox')).toBeFocused();
  await page.keyboard.type(String(count));
  await page.keyboard.press('Enter');
}

/** Puts down a bet with the smallest chip, and says that it's the one. */
export async function giveBet(page: Page, bet: number, chip: number): Promise<void> {
  for (let chips = 0; chips < bet; chips += chip) await give(page, `Add $${chip / 100}`);
  await expect(cards(page)).toHaveText(`Seat 3: bet $${bet / 100}`);
  // The key has to work wherever the focus is, and after a click on the table it's nowhere.
  if (!isPhone(page)) await page.evaluate(() => (document.activeElement as HTMLElement).blur());
  await give(page, 'Bet');
}

/** Goes through one step the way somebody would who gets everything right, up to the next one. */
export async function through(page: Page, script: LessonScript, at: number): Promise<void> {
  const step = script.steps[at]!;
  const isLast = at === script.steps.length - 1;
  await expect(words(page)).toHaveText(step.say);
  await seesWhatToGoBy(page, script, at);
  switch (step.ask) {
    case 'play':
      if (step.right === 'insurance') await give(page, 'Insure');
      else if (step.right === 'no insurance') await give(page, 'No insurance');
      else await give(page, PLAY_NAMES[step.right]);
      await expect(words(page)).toHaveText(step.then);
      break;
    case 'pick': {
      const right = step.all ? step.picks : step.picks.filter((pick) => pick.right);
      for (const { name, say } of right) {
        await give(page, name);
        await expect(words(page)).toContainText(say);
      }
      break;
    }
    case 'each card': {
      const { hand, dealer, next = '' } = step.deal!;
      const [one, two] = hand.split(' ');
      const [shows, faceDown] = dealer.split(' ');
      const seen = [one, shows, two, faceDown, ...next.split(' ').filter(Boolean)] as Rank[];
      for (const rank of seen) {
        const value = hiLoValue(rank);
        await give(page, value > 0 ? '+1' : value < 0 ? '−1' : '0');
      }
      await expect(words(page)).toHaveText(step.then);
      break;
    }
    case 'count':
    case 'true count':
      await giveCount(page, rightAt(script, at).count);
      await expect(words(page)).toHaveText(step.then);
      break;
    case 'decks left':
      await giveCount(page, rightAt(script, at).left, 0.5);
      await expect(words(page)).toHaveText(step.then);
      break;
    case 'lever':
      await giveLever(page, step.lever);
      await expect(words(page)).toHaveText(step.then);
      break;
    case 'bet': {
      const { bet, chip } = rightAt(script, at);
      await giveBet(page, bet, chip);
      await expect(words(page)).toHaveText(step.then);
      break;
    }
    case undefined:
  }
  await give(page, isLast ? 'Got it' : 'Next');
}
