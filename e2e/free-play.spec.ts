import { expect, test, type Page } from '@playwright/test';
import { dollars } from '../src/engine/money.ts';
import {
  DECKS,
  FREE_PLAY_UPGRADES,
  OTHERS,
  RULES_FROM,
  USUAL_TABLE,
  type TableChoice,
} from '../src/progress/free-play.ts';
import { SaveSlot } from '../src/progress/save.ts';
import {
  isInHand,
  losesBet,
  pickTable,
  Visit,
  waitingAt,
  type Free,
} from '../src/ui/free-play/visit.ts';
import { backText, LEAVES_A_BET, PLAYED_OUT, summaryText } from '../src/ui/free-play/words.ts';
import { StandIn } from '../src/ui/game/stand-in.ts';
import { Memory, Player } from '../src/ui/levels/testing/robot.ts';
import {
  button,
  cards,
  hurry,
  isPhone,
  press,
  resizeTo,
  tab,
  watchForProblems,
} from './at-a-table.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const GAME = 'the-long-count.game';
const FREE = 'the-long-count.free-play';

const PHONES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
];
const DESKTOPS = [
  { width: 1440, height: 900 },
  { width: 1366, height: 650 },
  { width: 1024, height: 768 },
];

/** Opens an address, five times as fast as usual, and collects anything that goes wrong on the page. */
async function open(page: Page, address: string): Promise<string[]> {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

const kept = (page: Page, place: string) =>
  page.evaluate((key) => localStorage.getItem(key), place);

/** What Free Play has kept in this browser. */
async function freePlay(page: Page): Promise<Free> {
  const memory = new Memory();
  memory.setItem(FREE, (await kept(page, FREE))!);
  const found = new SaveSlot<Free>(memory, 'free-play', 'test', FREE_PLAY_UPGRADES).look();
  if (found.kind !== 'game') throw new Error(`Free Play is ${found.kind}`);
  return found.game;
}

const cash = (page: Page) => page.locator('.cash');
const summary = (page: Page) => page.locator('.setup-summary');
const menu = (page: Page) => page.getByRole('dialog');
const group = (page: Page, name: string) => page.getByRole('radiogroup', { name, exact: true });
const choose = (page: Page, name: string, choice: string) =>
  group(page, name).getByLabel(choice, { exact: true }).check();

/** A phone has one group of choices at a time. */
async function goTo(page: Page, name: 'Table' | 'Rules' | 'Help'): Promise<void> {
  if (isPhone(page)) await page.getByRole('tab', { name }).tap();
}

/**
 * Presses a button that has just turned up. A press right away doesn't count, on purpose. This waits
 * long enough on a page that `open` has made faster, and not on any other.
 */
async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

async function sitDown(page: Page): Promise<void> {
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
}

/** Bets with the first chip and deals. */
async function deal(page: Page): Promise<void> {
  await press(page, page.locator('.key-chip').first());
  await press(page, button(page, 'Deal'));
}

/** Plays on until there's a bet to make or this is there, standing on everything. */
async function standUntil(page: Page, isThere: () => Promise<boolean>): Promise<void> {
  await expect(async () => {
    if (await isThere()) return;
    for (const name of ['Stand', 'No insurance']) {
      const one = page.locator(`.moves button:not([aria-disabled="true"])`, { hasText: name });
      // It can be gone a moment later, and then this mustn't wait for it.
      if (await one.isVisible()) await one.dispatchEvent('click', {}, { timeout: 200 });
    }
    expect(await isThere()).toBe(true);
  }).toPass({ intervals: [60], timeout: 60_000 });
}

const isBetting = (page: Page) => () => page.locator('.key-deal').isVisible();
const isPlaying = (page: Page) => () =>
  page.locator('.key-stand[aria-disabled="false"]').isVisible();

/** Into a hand that waits for the player. Now and then one is over before that. */
async function intoAHand(page: Page): Promise<void> {
  await expect(async () => {
    if (await isPlaying(page)()) return;
    if (await isBetting(page)()) {
      const { seat } = await freePlay(page);
      // Only one chip, however often this has to be tried.
      if (!seat?.sitting.table.seats[2]?.hands[0]) {
        const chip = page.locator('.key-chip').first();
        await chip.dispatchEvent('click', {}, { timeout: 200 });
      }
      await page.locator('.key-deal').dispatchEvent('click', {}, { timeout: 200 });
    }
    const no = page.locator('.key-decline');
    if (await no.isVisible()) await no.dispatchEvent('click', {}, { timeout: 200 });
    expect(await isPlaying(page)()).toBe(true);
  }).toPass({ intervals: [80], timeout: 60_000 });
}

/** The page as it is for somebody who comes back to this. */
async function comeBackTo(page: Page, saved: string): Promise<void> {
  await page.goto('about:blank');
  await page.goto('?scene');
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [FREE, saved]);
  await page.goto('?free-play');
}

/** What's kept of a table that was left on the player's turn, or while the last cards were coming. */
function leftDuring(moment: 'their turn' | 'the last cards', choice: TableChoice): string {
  for (let seed = 1; seed < 100; seed++) {
    const memory = new Memory();
    const slot = new SaveSlot<Free>(memory, 'free-play', 'before', FREE_PLAY_UPGRADES);
    const visit = new Visit(slot, pickTable(choice, seed, null), () => ({
      heat: true,
      talk: true,
    }));
    const stage = new StandIn();
    const sitting = visit.sitAt(stage);
    sitting.addChip(choice.smallestBet);
    sitting.deal();
    stage.playback.advance(60_000);
    if (sitting.view.step === 'insurance') sitting.insure(false);
    if (sitting.view.step !== 'play') continue;
    if (moment === 'the last cards') sitting.play('stand');
    if (isInHand(visit.free) && losesBet(visit.free) === (moment === 'their turn')) {
      return memory.getItem(FREE)!;
    }
  }
  throw new Error(`Nobody can be found during ${moment}.`);
}

/** Whether every word beside the buttons can be read, and nothing is on top of anything else. */
async function isAllInSight(page: Page): Promise<void> {
  const before = page.viewportSize()!;
  for (const window of isPhone(page) ? PHONES : DESKTOPS) {
    await page.setViewportSize(window);
    const look = () =>
      page.locator('.setup').evaluate((setup) => {
        const words = document.createRange();
        const summary = setup.querySelector('.setup-summary')!;
        words.selectNodeContents(summary);
        // The middle of each side, because the corners of a button are round.
        const isThere = (one: Element, { left, top, right, bottom }: DOMRect) => {
          const [x, y] = [(left + right) / 2, (top + bottom) / 2];
          const sides = [
            [left + 2, y],
            [right - 2, y],
            [x, top + 2],
            [x, bottom - 2],
          ] as const;
          return sides.every((side) => one.contains(document.elementFromPoint(...side)));
        };
        // One box for each line.
        const lines = [...words.getClientRects()];
        const buttons = [...setup.querySelectorAll('footer button, .setup-tabs button')];
        return {
          linesOutOfSight: lines.filter((line) => !isThere(summary, line)).length,
          buttonsOutOfSight: buttons
            .filter((one) => !isThere(one, one.getBoundingClientRect()))
            .map((one) => one.textContent),
        };
      });
    const what = `${window.width} by ${window.height}: ${await summary(page).innerText()}`;
    await expect.poll(look, what).toEqual({ linesOutOfSight: 0, buttonsOutOfSight: [] });
  }
  await page.setViewportSize(before);
}

test('a new visitor can bet at a table after two taps, or with nothing but the Enter key', async ({
  page,
}, info) => {
  const problems = await open(page, '');
  if (isPhone(page)) {
    await button(page, 'Free Play').tap();
    await expect(page.getByRole('heading', { name: 'Free Play' })).toBeVisible();
    await screenshot(page, info, 'free-play');
    await page.waitForTimeout(150);
    await button(page, 'Sit down').tap();
  } else {
    await expect(button(page, 'Pull up a chair')).toBeFocused();
    await tab(page);
    await expect(button(page, 'Free Play')).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(button(page, 'Sit down')).toBeFocused();
    await screenshot(page, info, 'free-play');
    await page.waitForTimeout(150);
    await page.keyboard.press('Enter');
  }
  await expect(cash(page)).toHaveText('Cash $2,500');
  // The third tap is a chip, and it's on the table.
  if (isPhone(page)) await button(page, /^Add \$25/).tap();
  else await page.keyboard.press('1');
  await expect(cards(page).filter({ hasText: 'Seat 3' })).toContainText('bet $25');
  await expect(cards(page)).toHaveCount(3);
  await screenshot(page, info, 'free-play-table');
  expect(problems).toEqual([]);
});

test('everything can be chosen in this window’s own way, and the table is as it was chosen', async ({
  page,
}) => {
  const problems = await open(page, '?free-play&seed=11');
  const choices = {
    Table: [
      ['Decks', '6'],
      ['Other players', '4'],
      ['Smallest bet', '$100'],
      ['Dealing speed', 'Casino'],
      ['Pit boss', 'Off'],
    ],
    Rules: [
      ['House rules', 'My own'],
      ['Blackjack pays', '6 to 5'],
      ['Dealer on soft 17', 'Hits'],
      ['Doubling', '10 or 11'],
      ['Double after a split', 'No'],
    ],
    Help: [
      ['Card values', 'Off'],
      ['Running count', 'When I ask'],
      ['True count', 'Always'],
      ['Bet advice', 'Always'],
      ['Play advice', 'Off'],
      ['Count checks', 'Every hand'],
    ],
  } as const;
  // On a desktop the page takes the focus there a moment after it can be seen. Before that, the first
  // arrow keys would go to this button.
  if (!isPhone(page)) await expect(button(page, 'Sit down')).toBeFocused();
  /** With the arrow keys, from wherever the choice is now. */
  const byKeyboard = async (name: string, choice: string) => {
    await group(page, name).locator('input:checked').focus();
    const wanted = group(page, name).getByLabel(choice, { exact: true });
    // Up to the last one and then back: in Safari the arrow keys don't go around.
    for (const arrow of ['ArrowRight', 'ArrowLeft']) {
      for (let key = 0; key < 5 && !(await wanted.isChecked()); key++) {
        await page.keyboard.press(arrow);
      }
    }
    await expect(wanted).toBeChecked();
  };
  for (const [name, all] of Object.entries(choices)) {
    await goTo(page, name as 'Table');
    for (const [what, choice] of all) {
      if (!isPhone(page)) await byKeyboard(what, choice);
      else await group(page, what).locator('label', { hasText: choice }).tap();
      await expect(group(page, what).getByLabel(choice, { exact: true })).toBeChecked();
    }
  }
  await expect(summary(page)).toHaveText(
    'Your own rules, six decks, four others at the table. You start with $10,000.',
  );
  if (isPhone(page)) await sitDown(page);
  else {
    await button(page, 'Sit down').focus();
    await page.keyboard.press('Enter');
  }

  await expect(cash(page)).toHaveText('Cash $10,000');
  await expect(cards(page)).toHaveCount(4);
  await expect(page.locator('.pit, .levers')).toHaveCount(0);
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'full');
  await expect(page.locator('.plate-true-count')).toHaveCount(1);
  await expect(button(page, 'Show running count')).toBeVisible();
  await expect(page.locator('.plate-card-values')).toHaveCount(0);
  await expect(page.locator('.plate-bet-advice')).toContainText('$100');
  await press(page, button(page, 'Settings'));
  await expect(menu(page).locator('.house-rules li')).toHaveText([
    'Blackjack pays 6 to 5, and insurance 2 to 1.',
    'The dealer hits soft 17.',
    'Double only on 10 or 11, and never after a split.',
    'Split up to four hands. Aces split once, one card each.',
    'Six decks, shuffled when about three quarters is out.',
    'Bet $100 or more. There’s no limit.',
  ]);
  await expect(menu(page)).toContainText('At this table, bet more from a true count of +5.');
  await press(page, button(page, 'Done'));
  await deal(page);
  // There's a question after the very first hand, where there wouldn't have been one.
  await standUntil(page, () => page.locator('.check').isVisible());

  // And it's all there the next time, for whoever wants a new table.
  await page.goto('?free-play');
  for (const [name, all] of Object.entries(choices)) {
    await goTo(page, name as 'Table');
    for (const [what, choice] of all) {
      await expect(group(page, what).getByLabel(choice, { exact: true }), what).toBeChecked();
    }
  }
  expect(problems).toEqual([]);
});

test('6 to 5 says what it costs, in dollars and at the bet that’s been chosen', async ({
  page,
}, info) => {
  await open(page, '?free-play');
  await goTo(page, 'Rules');
  await choose(page, 'House rules', 'My own');
  const cost = page.locator('.setup-cost');
  await expect(group(page, 'Blackjack pays').getByLabel('3 to 2')).toBeChecked();
  await expect(cost).toHaveCount(0);
  const says = async (words: string) => {
    await expect(cost).toHaveText(words);
    await expect(cost).toBeInViewport({ ratio: 1 });
  };
  await choose(page, 'Blackjack pays', '6 to 5');
  await says(
    'A blackjack on $25 pays $30 instead of $37.50. Over 100 hands that’s about $34 less for you, and more if you bet more.',
  );
  await screenshot(page, info, 'free-play-6-to-5');
  await goTo(page, 'Table');
  await choose(page, 'Smallest bet', '$100');
  await choose(page, 'Decks', '1');
  await goTo(page, 'Rules');
  await says(
    'A blackjack on $100 pays $120 instead of $150. Over 100 hands that’s about $138 less for you, and more if you bet more.',
  );
  await choose(page, 'House rules', 'Las Vegas');
  await expect(cost).toHaveCount(0);
});

test('one deck says beforehand that right bets get noticed there', async ({ page }) => {
  await open(page, '?free-play');
  const boss = group(page, 'Pit boss').locator('small');
  await expect(boss).toHaveText(
    'More than doubling your bet, again and again, gets you thrown out. You keep your chips',
  );
  await choose(page, 'Decks', '1');
  await expect(boss).toHaveText(
    'With one deck, right bets jump often, and that can get you thrown out. A tip or a drink helps',
  );
  await expect(boss).toBeInViewport({ ratio: 1 });
});

test('a table that’s closed in the middle of a hand is there again, with the same cards to come', async ({
  page,
}) => {
  await open(page, '?free-play&seed=21');
  await sitDown(page);
  await intoAHand(page);
  const before = await cards(page).allInnerTexts();
  const { seat, visit } = await freePlay(page);
  // No goodbye, no button: the page is just gone.
  await page.goto('about:blank');
  await page.goto('');
  await press(page, button(page, 'Free Play'));
  await expect(summary(page)).toHaveText(
    'Your table is still there, in the middle of a hand. Another one starts with $2,500.',
  );
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  expect(await cards(page).allInnerTexts()).toEqual(before);
  const back = await freePlay(page);
  expect(back.seat!.sitting.table).toEqual(seat!.sitting.table);
  expect(back.seat!.sitting.count).toEqual(seat!.sitting.count);
  expect(back.visit).toEqual(visit);
});

test('picking another table in the middle of a hand asks first, and then the bet stays there', async ({
  page,
}) => {
  await open(page, '?free-play&seed=22');
  await sitDown(page);
  await intoAHand(page);
  const before = (await freePlay(page)).altogether;
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Pick another table'));
  await goOn(page, 'New table');
  await expect(summary(page)).toHaveText(
    'You’re in the middle of a hand at your last table. If you leave it, what you’ve bet stays there.',
  );
  // Whoever thinks better of it is right back in the hand.
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Pick another table'));
  // The same question comes when something else has been picked.
  await choose(page, 'Decks', '2');
  await goOn(page, 'Sit down');
  await expect(summary(page)).toHaveText(/what you’ve bet stays there/);
  await goOn(page, 'Leave it');
  await expect(cash(page)).toHaveText('Cash $2,500');
  const after = await freePlay(page);
  expect(after.choice.decks).toBe(2);
  expect(after.altogether.won).toBe(before.won - dollars(25));
  expect(after.visit.hands).toBe(0);
});

test('the numbers say how it’s gone, what they’re based on and what had help, and can be cleared', async ({
  page,
}, info) => {
  await open(page, '?free-play&seed=23');
  await goTo(page, 'Help');
  await choose(page, 'Card values', 'Off');
  await choose(page, 'Running count', 'Off');
  await choose(page, 'True count', 'Off');
  await choose(page, 'Count checks', 'Every hand');
  await sitDown(page);
  /** A row of the numbers, with what's in each column. */
  const row = (name: string) =>
    page.locator('.numbers tr', { hasText: name }).locator('td').allInnerTexts();
  // Three hands with the smallest bet, with help for one of them, and nothing right about the count.
  for (let hand = 0; hand < 3; hand++) {
    await press(page, page.locator('.key-chip').first());
    if (hand === 1) await press(page, button(page, 'Show bet advice'));
    await press(page, button(page, 'Deal'));
    await standUntil(page, () => page.locator('.check').isVisible());
    if (isPhone(page)) {
      for (let step = 0; step < 15; step++) await button(page, 'Higher').tap();
    } else await page.getByRole('textbox').fill('15');
    await press(page, button(page, /^That’s it/));
    await goOn(page, 'Show them all');
    await goOn(page, 'Next hand');
    await expect(page.locator('.key-deal')).toBeVisible();
  }
  const { visit } = await freePlay(page);
  expect(visit.counts).toEqual({ alone: { right: 0, asked: 3 }, helped: { right: 0, asked: 0 } });
  expect([visit.hands, visit.bets.alone.asked, visit.bets.helped.asked]).toEqual([3, 2, 1]);
  const percent = ({ right, asked }: { right: number; asked: number }) =>
    `${Math.floor((100 * right) / asked)}% of ${asked}`;
  const won = visit.won / 100;
  const money = won === 0 ? 'Even' : `${won > 0 ? '+' : '−'}$${Math.abs(won)}`;

  await press(page, button(page, 'Settings'));
  const seen = async () => ({
    hands: await row('Hands'),
    won: await row('Won or lost'),
    counts: await row('Counts right'),
    bets: (await row('Bets right')).map((cell) => cell.split('\n')),
    plays: (await row('Plays right')).map((cell) => cell.split('\n')[0]),
  });
  const twice = <T>(one: T) => [one, one];
  const is = {
    hands: twice('3'),
    won: twice(money.replace('.5', '.50')),
    counts: twice('0% of 3'),
    bets: twice([percent(visit.bets.alone), `With help: ${percent(visit.bets.helped)}`]),
    plays: twice(percent(visit.plays.alone)),
  };
  expect(await seen()).toEqual(is);
  await screenshot(page, info, 'free-play-menu');

  // The same on a page of their own, and from there they can go.
  await press(page, button(page, 'Pick another table'));
  await press(page, button(page, 'Your results'));
  expect(await seen()).toEqual(is);
  await screenshot(page, info, 'free-play-numbers');
  await press(page, button(page, 'Clear these results'));
  await press(page, button(page, 'No, keep them'));
  expect(await seen()).toEqual(is);
  await press(page, button(page, 'Clear these results'));
  await press(page, button(page, 'Yes, clear them'));
  const none = { hands: twice('0'), won: twice('Even'), counts: twice('None yet') };
  await expect.poll(seen).toMatchObject(none);
  await goOn(page, 'Done');
  await goOn(page, 'Back to my table');
  // The money on the table is no part of them.
  await expect(cash(page)).toHaveText(`Cash $${(2500 + won).toLocaleString('en-US')}`);
});

test('somebody who loses everything takes more chips, and nobody lends them any', async ({
  page,
}) => {
  await open(page, '?free-play&seed=5');
  await choose(page, 'Dealing speed', 'Casino');
  await choose(page, 'Pit boss', 'Off');
  await choose(page, 'Other players', '0');
  await sitDown(page);
  const more = button(page, /^Out of chips/);
  await expect(async () => {
    if (await more.isVisible()) return;
    if (await isBetting(page)()) {
      // The biggest chip as often as it goes, which puts in everything.
      const all = page.locator('.key-chip').last();
      for (let chip = 0; chip < 12; chip++) await all.dispatchEvent('click', {}, { timeout: 200 });
      await page.locator('.key-deal').dispatchEvent('click', {}, { timeout: 200 });
    }
    for (const look of ['.key-hit[aria-disabled="false"]', '.key-decline']) {
      const one = page.locator(look);
      if (await one.isVisible()) await one.dispatchEvent('click', {}, { timeout: 200 });
    }
    expect(await more.isVisible()).toBe(true);
  }).toPass({ intervals: [60], timeout: 90_000 });
  await expect(more).toContainText('Take $2,500');
  await expect(page.locator('body')).not.toContainText(/Earl|lent|owe/);
  await press(page, more);
  await expect(cash(page)).toHaveText('Cash $2,500');
  const { visit } = await freePlay(page);
  expect(visit.won).toBe(dollars(-2_500));
});

test('the Story is the same to the letter after an evening of Free Play, in two tabs too', async ({
  page,
  context,
}) => {
  const player = new Player({}, 7, 9);
  player.playToTable('play');
  const saved = player.memory.getItem(GAME)!;
  await page.addInitScript(
    ([key, text]) => {
      if (!localStorage.getItem(key!)) localStorage.setItem(key!, text!);
    },
    [GAME, saved],
  );
  await open(page, '?finished=10');
  await press(page, button(page, 'Free Play'));
  await sitDown(page);
  for (let hand = 0; hand < 3; hand++) {
    await deal(page);
    await standUntil(page, isBetting(page));
  }
  expect(await kept(page, GAME)).toBe(saved);

  // Now with that very hand of the Story open in another tab, where it waits.
  const story = await context.newPage();
  await open(story, '?finished=10');
  await press(story, button(story, 'Carry on, Sam'));
  await expect(button(story, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  const opened = await kept(page, GAME);
  await press(page, button(page, 'Settings'));
  for (const name of ['Pit boss', 'Virgil', 'Reduce motion']) {
    await group(page, name).locator('input').last().check();
  }
  await expect(story.locator('.pit')).toHaveCount(0);
  await press(page, button(page, 'Done'));
  await deal(page);
  await expect(page.locator('.key-stand')).toBeVisible();
  // Left halfway, and by the shortest way there is.
  await page.goto('?story=3');
  await expect(page.getByRole('main')).toBeVisible();
  expect(await kept(page, GAME)).toBe(opened);
  await press(story, button(story, 'Stand'));
  await expect.poll(() => kept(story, GAME)).not.toBe(opened);
});

test('a table that’s open in two tabs is played in one, and can be taken back', async ({
  page,
  context,
}) => {
  await open(page, '?free-play&seed=24');
  await sitDown(page);
  const other = await context.newPage();
  await open(other, '?free-play');
  await goOn(other, 'Back to my table');
  await expect(button(other, 'Deal')).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You’re playing somewhere else');
  await goOn(page, 'Play here instead');
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(other.getByRole('heading', { level: 1 })).toHaveText(
    'You’re playing somewhere else',
  );
  // When there's nothing to take back, the button leads somewhere all the same, and says why.
  await other.evaluate((key) => {
    localStorage.setItem(key, localStorage.getItem(key)!.replace('"cash":', '"cash":1'));
  }, FREE);
  await goOn(other, 'Play here instead');
  await expect(summary(other)).toHaveText(/^Your last table was damaged and can’t be read\./);
  await expect(button(other, 'Sit down')).toBeVisible();
});

test('a hand that ends in another tab is nothing to be asked about any more', async ({
  page,
  context,
}) => {
  await open(page, '?free-play&seed=28');
  await sitDown(page);
  await intoAHand(page);
  const other = await context.newPage();
  await open(other, '?free-play');
  await goOn(other, 'New table');
  await expect(summary(other)).toHaveText(/what you’ve bet stays there/);
  await expect(button(other, 'Leave it')).toBeVisible();
  await standUntil(page, isBetting(page));
  await expect(summary(other)).toHaveText(/^Your table is still there, with \$/);
  await expect(button(other, 'Leave it')).toHaveCount(0);
  await expect(button(other, 'New table')).toBeVisible();
});

test('a browser that keeps nothing still plays, and says so before anything is lost', async ({
  page,
}, info) => {
  await page.addInitScript(() => {
    const keep = Reflect.get(Storage.prototype, 'setItem') as (...what: string[]) => void;
    Storage.prototype.setItem = function (...what) {
      if (document.title === 'There’s room again') keep.apply(this, what);
      else throw new DOMException('There’s no room.', 'QuotaExceededError');
    };
  });
  const problems = await open(page, '?free-play&seed=25');
  await sitDown(page);
  const warning = 'This browser isn’t keeping your table.';
  await expect(page.locator('.news')).toContainText(warning);
  await deal(page);
  await standUntil(page, isBetting(page));
  await expect(page.locator('.news')).toContainText(warning);
  const has = await cash(page).innerText();
  await press(page, button(page, 'Settings'));
  await expect(page.locator('.settings-not-kept')).toHaveCount(0);
  await press(page, button(page, 'Leave, and carry on later'));
  // The title says so too, because that's where most people close the page.
  await expect(page.locator('.title-note')).toHaveText(
    'This browser isn’t keeping your table in Free Play. If you close the page, it’s gone.',
  );
  await screenshot(page, info, 'title-not-kept');
  // As long as the page is open, it's still there.
  await press(page, button(page, 'Free Play'));
  await expect(summary(page)).toContainText(warning);
  await isAllInSight(page);
  await goOn(page, 'Back to my table');
  await expect(cash(page)).toHaveText(has);
  // As soon as something could be kept, nobody is warned any more.
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Pick another table'));
  await page.evaluate(() => (document.title = 'There’s room again'));
  await press(page, button(page, 'Your results'));
  await press(page, button(page, 'Clear these results'));
  await press(page, button(page, 'Yes, clear them'));
  await goOn(page, 'Done');
  await expect(summary(page)).toHaveText(/^Your table is still there, with \$/);
  await press(page, button(page, 'To the title'));
  await expect(button(page, 'Free Play')).toBeVisible();
  await expect(page.locator('.title-note')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a damaged table is started fresh and says so, and one from a newer page isn’t written over unasked', async ({
  page,
}) => {
  await open(page, '?free-play&seed=26');
  await sitDown(page);
  const good = (await kept(page, FREE))!;
  await comeBackTo(page, good.replace('"cash":250000', '"cash":990000'));
  await expect(summary(page)).toHaveText(/^Your last table was damaged and can’t be read\./);
  await isAllInSight(page);
  await sitDown(page);
  await expect(cash(page)).toHaveText('Cash $2,500');

  const newer = new Memory();
  const later = [...FREE_PLAY_UPGRADES, (game: unknown) => game];
  const { game } = new SaveSlot<Free>(
    { getItem: () => good, setItem: () => {} },
    'free-play',
    'a',
    FREE_PLAY_UPGRADES,
  ).look() as { game: Free };
  new SaveSlot<Free>(newer, 'free-play', 'later', later).take(game);
  await comeBackTo(page, newer.getItem(FREE)!);
  await expect(summary(page)).toHaveText(/newer version of this page/);
  await isAllInSight(page);
  await goOn(page, 'Sit down');
  await expect(summary(page)).toHaveText(/that this page can’t read\. A new one takes its place/);
  await isAllInSight(page);
  await goOn(page, 'No, wait');
  expect(await kept(page, FREE)).toBe(newer.getItem(FREE));
  await goOn(page, 'Sit down');
  await goOn(page, 'Sit down anyway');
  await expect(cash(page)).toHaveText('Cash $2,500');
});

test('Enter sits down from any of the choices, and on a phone the arrow keys go from group to group', async ({
  page,
}) => {
  await open(page, '?free-play&seed=31&motion=reduced');
  await expect(button(page, 'Sit down')).toBeVisible();
  if (isPhone(page)) {
    await page.getByRole('tab', { name: 'Table' }).focus();
    for (const name of ['Rules', 'Help', 'Table']) {
      await page.keyboard.press('ArrowDown');
      await expect(page.getByRole('tab', { name })).toBeFocused();
      await expect(page.getByRole('tab', { name })).toHaveAttribute('aria-selected', 'true');
    }
    await page.keyboard.press('ArrowUp');
    await expect(page.getByRole('tab', { name: 'Help' })).toBeFocused();
    await expect(group(page, 'Bet advice')).toBeVisible();
    await goTo(page, 'Table');
  } else {
    // Not before the page has taken the focus to the button, or Enter would only have pressed that.
    await expect(button(page, 'Sit down')).toBeFocused();
  }
  await group(page, 'Decks').locator('input:checked').focus();
  await page.keyboard.press('Enter');
  await expect(cash(page)).toHaveText('Cash $2,500');
});

test('the results are this visit’s in one column and all of them in the other, and say what’s different about plays here', async ({
  page,
}) => {
  await open(page, '?free-play');
  const memory = new Memory();
  const slot = new SaveSlot<Free>(memory, 'free-play', 'before', FREE_PLAY_UPGRADES);
  const free = pickTable(USUAL_TABLE, 7, null);
  free.visit = { ...free.visit, hands: 12, won: dollars(50) };
  free.altogether = { ...free.altogether, hands: 3_456, won: dollars(-200) };
  slot.take(free);
  await comeBackTo(page, memory.getItem(FREE)!);
  await press(page, button(page, 'Your results'));
  const row = (name: string) => page.getByRole('row', { name });
  await expect(page.getByRole('columnheader')).toHaveText(['This visit', 'Altogether']);
  await expect(row('Hands').getByRole('cell')).toHaveText(['12', '3,456']);
  await expect(row('Won or lost').getByRole('cell')).toHaveText(['+$50', '−$200']);
  await expect(page.locator('.screen-words')).toContainText(
    'Here the count decides on insurance and four other plays. The Story teaches them at level 8.',
  );
});

test('help that’s picked goes along to the table that waits, and anything else is for a new one', async ({
  page,
}) => {
  await open(page, '?free-play&seed=30&motion=reduced');
  await sitDown(page);
  await expect(page.locator('.plate-running-count')).toBeVisible();
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Pick another table'));
  await goTo(page, 'Help');
  await choose(page, 'Running count', 'When I ask');
  await choose(page, 'Card values', 'Off');
  // It's still the same table, so going back to it is still what's offered first.
  await expect(summary(page)).toHaveText(
    'Your table is still there, with $2,500. Another one starts with $2,500.',
  );
  await expect(page.locator('.setup .key-gold')).toHaveText(/Back to my table/);
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Show running count')).toBeVisible();
  await expect(page.locator('.plate-card-values')).toHaveCount(0);
  const { choice } = await freePlay(page);
  expect(choice).toMatchObject({ decks: 4, aids: { 'running count': 'on request' } });
});

test('being thrown out leads to another table, or to a different one', async ({ page }) => {
  await open(page, '?free-play&seed=27&pace=full');
  await choose(page, 'Decks', '1');
  await sitDown(page);
  await press(page, button(page, /^Walk away/));
  const ending = page.locator('.leaving');
  await expect(ending).toBeVisible();
  // One of them goes on with the chips, and the other begins with new ones.
  await expect(ending).toContainText('At a table like this one you go on with your chips.');
  await goOn(page, 'Another table like this');
  await expect(cash(page)).toHaveText('Cash $2,500');
  expect((await freePlay(page)).tables).toBe(1);
  await press(page, button(page, /^Walk away/));
  await goOn(page, 'Pick another table');
  await expect(group(page, 'Decks').getByLabel('1', { exact: true })).toBeChecked();
  await expect(button(page, 'Sit down').or(button(page, 'New table'))).toBeVisible();
});

test('somebody who had walked away comes back to a table to play at, with their chips', async ({
  page,
}) => {
  await open(page, '?free-play&seed=3&pace=full&shoe=10 6 10 10 10 5');
  await goTo(page, 'Table');
  await choose(page, 'Other players', '0');
  await sitDown(page);
  await deal(page);
  await press(page, button(page, 'Stand'));
  await expect(button(page, 'Deal').or(button(page, /^Same bet/))).toBeVisible();
  await expect(cash(page)).toHaveText('Cash $2,525');
  await press(page, button(page, /^Walk away/));
  await goOn(page, 'Pick another table');
  await expect(summary(page)).toHaveText(
    'You’ve left your last table, with $2,525. Another one starts with $2,500.',
  );
  await goOn(page, 'Back to my table');
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(cash(page)).toHaveText('Cash $2,525');
  await expect(page.locator('.leaving')).toHaveCount(0);
  expect((await freePlay(page)).tables).toBe(1);
});

test('the rules are one tap away while playing, in sight at once in every window', async ({
  page,
}) => {
  await open(page, '?free-play&seed=28');
  await sitDown(page);
  for (const window of isPhone(page) ? PHONES : DESKTOPS) {
    await resizeTo(page, window);
    await press(page, button(page, 'Settings'));
    const rules = menu(page).locator('.house-rules li');
    await expect(rules).toHaveCount(6);
    // The last ones take a scroll on the very smallest phones, as in the Story.
    const first = window.height < 350 ? 4 : 6;
    for (const rule of (await rules.all()).slice(0, first)) {
      await expect(rule).toBeInViewport({ ratio: 1 });
      const covered = await rule.evaluate((one) => {
        const { left, bottom } = one.getBoundingClientRect();
        return !one.contains(document.elementFromPoint(left + 5, bottom - 5));
      });
      expect([window, await rule.innerText(), covered]).toEqual([
        window,
        await rule.innerText(),
        false,
      ]);
    }
    await press(page, button(page, 'Done'));
  }
});

test('every choice fits in every window, is big enough for a thumb, and says when there’s more below', async ({
  page,
}, info) => {
  await open(page, '?free-play');
  for (const window of isPhone(page) ? PHONES : DESKTOPS) {
    await page.setViewportSize(window);
    const where = `${window.width} by ${window.height}`;
    await goTo(page, 'Rules');
    await choose(page, 'House rules', 'My own');
    await choose(page, 'Blackjack pays', '6 to 5');
    for (const name of ['Table', 'Rules', 'Help'] as const) {
      await goTo(page, name);
      const panels = page.locator('.setup-panel');
      for (const panel of await panels.all()) {
        await panel.evaluate((one) => one.scrollTo(0, 0));
        const fits = await panel.evaluate((one) => {
          const last = one.querySelector(':scope > :nth-last-child(1 of .choice, ul, p)')!;
          return last.getBoundingClientRect().bottom <= one.getBoundingClientRect().bottom;
        });
        await expect(panel.getByRole('button', { name: 'More below' }), where).toHaveCount(
          fits ? 0 : 1,
        );
        for (const label of await panel.locator('.choices label').all()) {
          await label.locator('input').focus();
          const look = () =>
            label.evaluate((one) => {
              const { left, top, width, height } = one.getBoundingClientRect();
              const span = one.querySelector('span')!;
              const there = document.elementFromPoint(left + width / 2, top + height / 2);
              return {
                isBigEnough: height >= 44,
                fits: span.scrollWidth <= Math.ceil(width) + 1,
                isThere: one.contains(there),
              };
            });
          const what = `${where}: ${await label.innerText()}`;
          await expect.poll(look, what).toEqual({ isBigEnough: true, fits: true, isThere: true });
        }
      }
      await screenshot(page, info, `setup-${name.toLowerCase()}-${window.width}`);
    }
    for (const one of await page.locator('.setup footer button, .setup-tabs button').all()) {
      const box = (await one.boundingBox())!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.y + box.height).toBeLessThanOrEqual(window.height);
      expect(box.x + box.width).toBeLessThanOrEqual(window.width);
    }
  }
});

test('what’s said beside the way on can be read to the last word in every window', async ({
  page,
}, info) => {
  const tables = RULES_FROM.flatMap((rulesFrom) =>
    DECKS.flatMap((decks) =>
      OTHERS.map((others): TableChoice => ({ ...USUAL_TABLE, rulesFrom, decks, others })),
    ),
  );
  /** What's waiting at a table that was left like that. */
  const waits = (saved: string) => {
    const memory = new Memory();
    memory.setItem(FREE, saved);
    const found = new SaveSlot<Free>(memory, 'free-play', 'test', FREE_PLAY_UPGRADES).look();
    if (found.kind !== 'game') throw new Error(`Free Play is ${found.kind}`);
    return waitingAt(found.game);
  };
  const says = (choice: TableChoice) => summaryText(choice);
  const longest = tables.toSorted((one, other) => says(other).length - says(one).length)[0]!;
  const problems = await open(page, '?free-play');
  for (const [name, smallestBet] of Object.entries({ little: 5, much: 100 })) {
    const choice: TableChoice = { ...longest, smallestBet: dollars(smallestBet) };
    const saved = leftDuring('their turn', choice);
    await comeBackTo(page, saved);
    await expect(summary(page)).toHaveText(backText(choice, waits(saved)));
    await isAllInSight(page);
    await screenshot(page, info, `setup-comes-back-${name}`);
    // Whatever somebody has there stays there, and it says so before they sit down somewhere else.
    await goTo(page, 'Table');
    const others = choice.others === 3 ? 4 : 3;
    await choose(page, 'Other players', String(others));
    await expect(summary(page)).toHaveText(summaryText({ ...choice, others }, waits(saved)));
    await isAllInSight(page);
    await comeBackTo(page, saved);
  }
  await goOn(page, 'New table');
  await expect(summary(page)).toHaveText(LEAVES_A_BET);
  await isAllInSight(page);
  await comeBackTo(page, leftDuring('the last cards', longest));
  await goOn(page, 'New table');
  await expect(summary(page)).toHaveText(PLAYED_OUT);
  await isAllInSight(page);
  expect(problems).toEqual([]);
});

test('Free Play is fetched when it’s asked for, and says so when it can’t be', async ({
  page,
  context,
}) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  await page.goto('');
  await expect(button(page, 'Free Play')).toBeVisible();
  // Whatever the title still wants has been asked for by then.
  await page.waitForTimeout(500);
  expect(asked.filter((address) => /FreePlay|FreeTable|LessonsPage/.test(address))).toEqual([]);
  await context.setOffline(true);
  await press(page, button(page, 'Free Play'));
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This didn’t load');
  await context.setOffline(false);
  await page.waitForTimeout(500);
  await press(page, button(page, 'Try again'));
  await press(page, button(page, 'Free Play'));
  await expect(button(page, 'Sit down')).toBeVisible();
  // The table itself is on its way by now.
  await expect.poll(() => asked.some((address) => /FreeTable/.test(address))).toBe(true);
});
