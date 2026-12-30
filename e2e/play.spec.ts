import { expect, test, type Locator, type Page } from '@playwright/test';
import { DESKTOP, fit, PHONE } from '../src/table/layout.ts';
import { HOLD_TO_READ } from '../src/ui/game/pit-words.ts';
import {
  button,
  cards,
  isPhone,
  isWebKit,
  listenToNotes,
  onTheTable,
  press,
  resizeTo,
  sitDown,
  tab,
  wheel,
} from './at-a-table.ts';
import { difference } from './pictures.ts';
import { screenshot } from './screenshot.ts';

// These tests are about what happens and not how sharp it looks. The pipeline draws without a
// graphics chip, and three dots for every pixel would take it so long that the page falls behind.
test.use({ deviceScaleFactor: 1 });

/** Lets time pass on a page with a clock of its own, without drawing every frame in between. */
async function pass(page: Page, milliseconds: number): Promise<void> {
  // The table never takes a bigger step than a quarter of a second.
  for (let left = milliseconds; left > 0; left -= 200) {
    await page.clock.fastForward(Math.min(200, left));
  }
}

/** From here on, time only passes on the page when the test says so. */
async function holdTheClock(page: Page): Promise<void> {
  // It has to be a moment that hasn't come yet, however long the page takes to hear about it.
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 20_000);
}

/** Waits until this is what came of the last count check. */
async function expectVerdict(page: Page, verdict: string): Promise<void> {
  const last = () =>
    page.evaluate(() => (window as unknown as { verdicts: string[] }).verdicts.at(-1));
  await expect.poll(last).toBe(verdict);
}

const running = (page: Page) => page.locator('.plate-running-count b');
const trueCount = (page: Page) => page.locator('.plate-true-count b');
const question = (page: Page) => page.getByRole('heading', { level: 2 });

/** Moves the strip of numbers to an answer by tapping the ones that can be seen. */
async function tapAnswer(page: Page, answer: number): Promise<void> {
  const strip = page.getByRole('slider');
  await expect(strip).toHaveAttribute('aria-valuenow', '0');
  let at = 0;
  while (at !== answer) {
    at += Math.max(-3, Math.min(3, answer - at));
    const text = at > 0 ? `+${at}` : at < 0 ? `−${-at}` : '0';
    await strip.getByText(text, { exact: true }).tap();
    await expect(strip).toHaveAttribute('aria-valuenow', String(at));
  }
  await page.getByRole('button', { name: /^That’s it/ }).tap();
}

/**
 * One deck, dealt to a player alone, up to the shuffle: every play there is, every way a hand can
 * end, and a check after each hand. The count is worked out by hand.
 */
const SHOE = [
  '10 7 9 10', // 19 stands and beats 17. The count is −2.
  '2 Q 6 7 3 9', // 8, then 11, then 20, which beats 17. The count is 0.
  '6 6 5 J K 8', // 11 doubles to 21, and the dealer busts with 24. The count is +1.
  '8 A 8 5 3 10 2 9 4', // No insurance. 8 3 10 beats the dealer's 20, and 8 2 9 loses. +3.
  'J 9 Q 7 2', // 20 beats 18, and the cut card comes out. +2.
].join(' ');
/**
 * Chance picks the kind of question. With this seed none of the first ones is for the decks left,
 * and it's the true count wherever that's of use.
 */
const FOR_THE_COUNT = 'checks=every-hand&seed=78';
const WHOLE_SHOE = `?table&town=hot-springs&others=0&pace=full&${FOR_THE_COUNT}&shoe=${SHOE}`;

/** What each round needs, whoever's hands are doing it. */
interface Hands {
  bet(): Promise<void>;
  play(name: 'Hit' | 'Stand' | 'Double' | 'Split' | 'No insurance'): Promise<void>;
  answer(count: number): Promise<void>;
  goOn(): Promise<void>;
}

async function playWholeShoe(page: Page, hands: Hands): Promise<void> {
  const cash = page.locator('.cash');
  await expect(cash).toHaveText('Cash $2,000');

  await hands.bet();
  await hands.play('Stand');
  await expect(question(page)).toHaveText('What’s the running count?');
  await expect(cash).toBeHidden();
  await hands.answer(-2);
  await expectVerdict(page, 'Right. It’s −2.');

  await hands.bet();
  await hands.play('Hit');
  await expect(cards(page).last()).toContainText('11, to play');
  await hands.play('Hit');
  await expect(cards(page).last()).toContainText('20, to play');
  await hands.play('Stand');
  // A wrong answer this time. The cards that come back are the ones since the last right one.
  await expect(question(page)).toBeVisible();
  await hands.answer(3);
  await expectVerdict(page, 'It’s 0, and you said +3.');
  const again = page.getByRole('list', { name: 'The cards again' }).getByRole('listitem');
  await expect(again).toHaveCount(7);
  const back = await again.evaluateAll((items) =>
    items.map((item) => [...item.children].map(({ textContent }) => textContent).join(' ')),
  );
  expect(back.map((line) => line.replace(/[♠♥♦♣]/, ''))).toEqual([
    'From −2',
    '2 +1 −1',
    'Q −1 −2',
    '6 +1 −1',
    '3 +1 0',
    '9 0 0',
    '7 0 0',
  ]);
  await hands.goOn();

  await hands.bet();
  await hands.play('Double');
  await expect(question(page)).toBeVisible();
  await hands.answer(1);
  await expectVerdict(page, 'Right. It’s +1.');

  await hands.bet();
  await hands.play('No insurance');
  await hands.play('Split');
  await expect(cards(page).nth(1)).toContainText('11, to play');
  await hands.play('Hit');
  await expect(cards(page).nth(2)).toContainText('10, to play');
  await hands.play('Hit');
  await expect(cards(page).nth(2)).toContainText('19, to play');
  await hands.play('Stand');
  // Half a deck is left, so 3 is a true count of 6.
  await expect(question(page)).toHaveText('What’s the true count?');
  await hands.answer(6);
  await expectVerdict(page, 'Right. It’s +6.');

  await hands.bet();
  await hands.play('Stand');
  // Before the shuffle, and so about the shoe that's gone.
  await expect(question(page)).toBeVisible();
  await hands.answer(4);
  await expectVerdict(page, 'Right. It’s +4.');
  // Five hands: +25, +25, +50, then +25 and −25, and +25.
  await expect(cash).toHaveText('Cash $2,125');
  await expect(running(page)).toHaveText('0');
}

test('a whole shoe can be played with only the controls of this window', async ({ page }) => {
  const problems = await sitDown(page, WHOLE_SHOE);
  if (isPhone(page)) {
    let bets = 0;
    await playWholeShoe(page, {
      bet: async () => {
        // The first bet is a chip, and after that it's the same one again.
        await press(page, bets === 0 ? button(page, 'Add $25') : button(page, /^Same bet/));
        bets += 1;
        await press(page, button(page, 'Deal'));
      },
      play: (name) => press(page, button(page, name)),
      answer: (count) => tapAnswer(page, count),
      goOn: () => press(page, button(page, 'Next hand')),
    });
  } else {
    // From here on nothing but the keyboard, and it always shows where it is.
    const keys = { Hit: 'h', Stand: 's', Double: 'd', Split: 'p', 'No insurance': 'n' };
    const key = async (name: string) => {
      await page.keyboard.press(name);
      expect(await focusRing(page)).toBe('shown');
    };
    let plays = 0;
    await playWholeShoe(page, {
      bet: async () => {
        await expect(page.getByRole('button', { name: /^Add \$25/ })).toBeVisible();
        await key('1');
        await key('Enter');
      },
      play: async (name) => {
        const target = button(page, name);
        await expect(target).toHaveAttribute('aria-disabled', 'false');
        plays += 1;
        if (plays !== 2) return key(keys[name]);
        // Once without the letters, for someone who goes from button to button.
        await tab(page);
        expect(await focusRing(page)).toBe('shown');
        await expect(target).toBeFocused();
        await key('Enter');
      },
      answer: async (count) => {
        await expect(page.getByRole('textbox', { name: 'Your answer' })).toHaveValue('0');
        for (const letter of String(count)) await key(letter);
        await key('Enter');
      },
      goOn: () => key('Enter'),
    });
  }
  expect(problems).toEqual([]);
});

/** Whether something has the focus, can be seen, and has a ring around it. */
async function focusRing(page: Page): Promise<string> {
  return page.evaluate(async () => {
    // What had the focus may just have gone, so the page gets a moment to move it.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const at = document.activeElement;
    if (!at || at === document.body) return 'nothing has the focus';
    if (!at.matches(':focus-visible')) return `no ring on ${at.className}`;
    const { width, height } = at.getBoundingClientRect();
    if (width === 0 || height === 0) return `${at.className} can't be seen`;
    const { outlineStyle, outlineWidth } = getComputedStyle(at);
    return outlineStyle === 'solid' && parseFloat(outlineWidth) >= 2 ? 'shown' : 'no outline';
  });
}

test('buttons are big enough for a thumb, and stay off the cards', async ({ page }) => {
  const windows = isPhone(page)
    ? [
        { width: 844, height: 390 },
        { width: 667, height: 375 },
        { width: 568, height: 320 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
      ];
  const layout = isPhone(page) ? PHONE : DESKTOP;
  const wrong: string[] = [];
  /** Everything on the table is clear of these parts: src/table/layout.test.ts tries a thousand mixes. */
  const look = async (when: string) => {
    for (const window of windows) {
      await page.setViewportSize(window);
      const { scale, x } = fit(layout, window);
      const canvas = page.locator('canvas').first();
      await expect(canvas).toHaveCSS('width', `${window.width}px`);
      await page.waitForTimeout(200);
      const free = Object.values(layout.keptFree).flat();
      const boxes = await page.getByRole('button').evaluateAll((all) =>
        all.map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return { name: one.textContent, left, top, right, bottom };
        }),
      );
      expect(boxes.length).toBeGreaterThan(3);
      // Whoever presses the edge of one has to get that one, and never the one that lies on it.
      for (const [at, one] of boxes.entries()) {
        for (const other of boxes.slice(at + 1)) {
          const across = Math.min(one.right, other.right) - Math.max(one.left, other.left);
          const down = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
          if (across <= 1 || down <= 1) continue;
          const by = `${Math.round(across)} by ${Math.round(down)}`;
          wrong.push(`${one.name} and ${other.name} overlap ${when}, at ${window.width}: ${by}`);
        }
      }
      for (const { name, left, top, right, bottom } of boxes) {
        const where = `${name} ${when}, at ${window.width} by ${window.height}`;
        const [width, height] = [right - left, bottom - top];
        if (width < 44 || height < 44) wrong.push(`${where} is ${width} by ${height}`);
        if (right > window.width || bottom > window.height) wrong.push(`${where} is cut off`);
        const inOne = free.some((area) => {
          const edge = 0.6;
          const below = area.y + area.h >= layout.height ? Infinity : (area.y + area.h) * scale;
          return (
            left >= x + area.x * scale - edge &&
            right <= x + (area.x + area.w) * scale + edge &&
            top >= area.y * scale - edge &&
            bottom <= below + edge
          );
        });
        // On the smallest phones a button that's big enough is a little bigger than its place.
        if (!inOne && window.width > 600) wrong.push(`${where} is over the table`);
      }
    }
    await page.setViewportSize(windows[0]!);
  };
  // Everything on request, so that every aid is a button too.
  await sitDown(page, '?table&others=4&pace=full&aids=o,o,o,o,o&shoe=9 8 8 9 9 A 8 7 8 9 7 6');
  await look('before a bet');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'No insurance')).toBeVisible();
  await look('with insurance');
  await press(page, button(page, 'No insurance'));
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
  await look('with a hand to play');
  expect(wrong).toEqual([]);
});

test('a count check hides every aid, starts at 0, and stays off the discard tray', async ({
  page,
}, info) => {
  await sitDown(
    page,
    `?table&others=0&pace=full&${FOR_THE_COUNT}&aids=a,a,a,a,a&shoe=5 6 4 6 2 3 3`,
  );
  await expect(running(page)).toHaveText('0');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Hit'));
  await expect(page.locator('.plate-play-advice')).toContainText('Hit');
  await press(page, button(page, 'Stand'));
  await expect(question(page)).toBeVisible();
  await expect(cards(page)).toHaveCount(0);
  await expect(page.locator('.plate')).toHaveCount(0);
  await expect(page.locator('.key-ask')).toHaveCount(0);
  // Seven low cards: a count of 7, and a true count of 3. Neither is anywhere on the page, except
  // among all the other numbers to choose from.
  const text = await page.locator('body').innerText();
  const strip = isPhone(page) ? await page.getByRole('slider').innerText() : '';
  expect(text.replace(strip, '')).not.toMatch(/\+[37]\b|advice|\$100|same bet/i);
  await screenshot(page, info, 'count-check');

  const answer = page.getByRole(isPhone(page) ? 'slider' : 'textbox', { name: 'Your answer' });
  if (isPhone(page)) await expect(answer).toHaveAttribute('aria-valuenow', '0');
  else await expect(answer).toHaveValue('0');
  const panel = (await page.getByRole('region').boundingBox())!;
  const { tray } = isPhone(page) ? PHONE : DESKTOP;
  expect(panel.y).toBeGreaterThan(tray.y + tray.h);

  // Afterward they're all back.
  if (isPhone(page)) await tapAnswer(page, 3);
  else await page.keyboard.type('3\n');
  await expect(running(page)).toHaveText('+7');
  await expect(trueCount(page)).toHaveText('+3');
  await expect(page.locator('.plate-bet-advice')).toContainText('$100');
});

test('a card is counted when it lands, and not while it is in the air', async ({ page }) => {
  // The page gets a clock that this test moves by hand, so that a slow computer can't miss it.
  await page.clock.install();
  for (const motion of ['full', 'reduced']) {
    await sitDown(page, `?table&others=0&pace=tap&motion=${motion}&aids=a,a,a,a,a&shoe=5 6 K A`, 1);
    await press(page, page.getByRole('button', { name: /^Add \$25/ }));
    await press(page, button(page, 'Deal'));
    await pass(page, 1000);
    await holdTheClock(page);
    const next = button(page, 'Next');
    // The five, the six, the king, and then the card that's face down.
    for (const [before, after] of [
      ['0', '+1'],
      ['+1', '+2'],
      ['+2', '+1'],
      ['+1', '+1'],
    ] as const) {
      const words = await onTheTable(page).innerText();
      await press(page, next);
      await pass(page, 330);
      await expect(running(page)).toHaveText(before);
      expect(await onTheTable(page).innerText()).toBe(words);
      await pass(page, 300);
      await expect(running(page)).toHaveText(after);
      expect(await onTheTable(page).innerText()).not.toBe(words);
    }
    // Nothing says that the face-down card is an ace.
    await expect(page.locator('body')).not.toContainText(/\bace\b/);
    await page.clock.resume();
  }
});

test('each aid can be always on, on request or gone, on its own', async ({ page }) => {
  await sitDown(page, '?table&others=0&pace=full&checks=never&aids=g,g,g,g,g&shoe=10 10 6 7');
  const set = async (aid: string, setting: 'Always' | 'When I ask' | 'Off') => {
    await press(page, button(page, 'Settings'));
    await page.getByRole('radiogroup', { name: aid }).getByLabel(setting).check();
    await press(page, button(page, 'Done'));
  };
  const plates = page.locator('.plate, .key-ask');
  const says: [aid: string, text: RegExp][] = [
    ['Card values', /2–6 \+1/],
    ['Running count', /0/],
    ['True count', /0/],
    ['Bet advice', /\$25/],
    ['Play advice', /Hit/],
  ];
  for (const [aid, text] of says) {
    if (aid === 'Play advice') {
      // The only one that needs a hand to be about.
      await press(page, page.getByRole('button', { name: /^Add \$25/ }));
      await press(page, button(page, 'Deal'));
      await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
    }
    await expect(plates).toHaveCount(0);
    await set(aid, 'Always');
    await expect(plates).toHaveCount(1);
    await expect(plates).toHaveText(text);
    await set(aid, 'When I ask');
    await expect(plates).toHaveCount(1);
    await expect(plates).not.toHaveText(text);
    await press(page, page.getByRole('button', { name: `Show ${aid.toLowerCase()}` }));
    await expect(plates).toHaveText(text);
    await set(aid, 'Off');
  }
  await expect(plates).toHaveCount(0);
});

test('the settings take effect at once, and nothing moves while they are open', async ({
  page,
}) => {
  await sitDown(page, '?table&others=0&pace=tap&checks=never&seed=78&shoe=10 10 9 7');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await expect(cards(page).last()).toContainText('bet $25');
  await press(page, button(page, 'Settings'));
  const choose = (group: string, choice: string) =>
    page.getByRole('radiogroup', { name: group }).getByLabel(choice, { exact: true }).check();
  await choose('Dealing speed', 'Casino');
  await choose('Count checks', 'Every hand');
  // At this speed all four cards would be out by now. But the player can't see the table.
  const before = await page.locator('.table-words').innerText();
  await page.waitForTimeout(1500);
  expect(await page.locator('.table-words').innerText()).toBe(before);

  // Without a single tap, the cards now come by themselves.
  await press(page, button(page, 'Done'));
  await expect(cards(page).last()).toContainText('19, to play');
  // And there's a check after the hand, where there wasn't going to be one.
  await press(page, button(page, 'Stand'));
  await expect(question(page)).toHaveText('What’s the running count?');
});

test('the sign of a key lies beside what’s written on its button, and never on it', async ({
  page,
}) => {
  await sitDown(page, '?table&others=0&pace=full&checks=never&shoe=10 10 9 7&cash=9000');
  const signs = page.locator('.key kbd');
  if (isPhone(page)) {
    // Nobody has those keys there.
    await expect(signs).toHaveCount(0);
    return;
  }
  /** The buttons whose sign lies on their own words, in every window. */
  const covered = async () => {
    const all: string[] = [];
    for (const window of [
      { width: 1024, height: 768 },
      { width: 1440, height: 900 },
    ]) {
      await resizeTo(page, window);
      all.push(
        ...(await signs.evaluateAll((all) =>
          all.flatMap((sign) => {
            const button = sign.closest('button')!;
            const on = sign.getBoundingClientRect();
            const texts = [...button.querySelectorAll('*'), button].flatMap((one) =>
              [...one.childNodes].filter((node) => node.nodeType === 3 && !one.closest('[hidden]')),
            );
            const isOn = texts.some((text) => {
              const range = document.createRange();
              range.selectNodeContents(text);
              return [...range.getClientRects()].some(
                (at) =>
                  Math.min(at.right, on.right) - Math.max(at.left, on.left) > 1 &&
                  // The letters don't fill the height of their line.
                  Math.min(at.bottom, on.bottom) - Math.max(at.top + 0.2 * at.height, on.top) > 1,
              );
            });
            return isOn ? [button.textContent] : [];
          }),
        )),
      );
    }
    return all;
  };
  expect(await signs.count()).toBeGreaterThan(4);
  await press(page, button(page, 'Add $1,000'));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  expect(await covered()).toEqual([]);
  await press(page, button(page, 'Stand'));
  await expect(button(page, /^Same bet/)).toBeVisible();
  expect(await covered()).toEqual([]);
});

test('everything in the settings can be reached, and it says so when there is more below', async ({
  page,
}, info) => {
  const windows = isPhone(page)
    ? [
        { width: 932, height: 430 },
        { width: 844, height: 390 },
        { width: 667, height: 375 },
        { width: 568, height: 320 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
        { width: 1024, height: 540 },
      ];
  await sitDown(page, '?table&others=2&seed=3');
  await press(page, button(page, 'Settings'));
  const dialog = page.getByRole('dialog');
  const more = button(page, 'More below: sound');
  /** The first thing in the settings that a finger can't get at right now, by where it is. */
  const covered = (what: Locator) =>
    what.evaluateAll((all) =>
      all
        .filter((one) => {
          const { left, top, width, height } = one.getBoundingClientRect();
          const there = document.elementFromPoint(left + width / 2, top + height / 2);
          return !one.contains(there) && !one.closest('label')?.contains(there);
        })
        .map((one) => one.closest('label, a, button')!.textContent),
    );
  const top = () => dialog.evaluate((one) => one.scrollTo(0, 0));
  for (const window of windows) {
    const where = `${window.width} by ${window.height}`;
    await page.setViewportSize(window);
    await top();
    const fits = await dialog.evaluate((one) => one.scrollHeight <= one.clientHeight);
    await expect(more, where).toHaveCount(fits ? 0 : 1);
    await screenshot(page, info, `settings-${window.width}`);
    if (!fits) {
      expect([where, ...(await covered(more))]).toEqual([where]);
      // A tap or two goes to the end, and then there isn't any more.
      await expect(async () => {
        if (await more.isVisible()) await press(page, more);
        await expect(more, where).toHaveCount(0, { timeout: 300 });
      }).toPass({ intervals: [50], timeout: 5_000 });
      expect([where, ...(await covered(page.getByRole('slider')))]).toEqual([where]);
      await top();
      await expect(more, where).toHaveCount(1);
      // And so does moving it by hand.
      await wheel(page, dialog, 2_000);
      await expect(more, where).toHaveCount(0);
      await top();
    }
    // Every single thing in it, going from one to the next. The way out is always there.
    const all = dialog.locator('input, a, header button');
    expect(await all.count()).toBeGreaterThan(30);
    for (const one of await all.all()) {
      await one.focus();
      await expect.poll(() => covered(one), where).toEqual([]);
      expect([where, ...(await covered(button(page, 'Done')))]).toEqual([where]);
    }
    await top();
  }
});

test('what each card counts is really drawn on it', async ({ page }) => {
  const picture = async (aids: string) => {
    await sitDown(page, `?table&others=0&pace=full&checks=never&aids=${aids}&shoe=10 10 6 7`);
    await press(page, page.getByRole('button', { name: /^Add \$25/ }));
    await press(page, button(page, 'Deal'));
    await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
    // Only the table itself. The aids beside it change too, and that's not what this is about.
    await page.addStyleTag({ content: '.around { visibility: hidden }' });
    await page.waitForTimeout(300);
    return page.locator('.table-picture canvas').screenshot();
  };
  const [without, again, withValues] = [
    await picture('g,g,g,g,g'),
    await picture('g,g,g,g,g'),
    await picture('a,g,g,g,g'),
  ];
  // Safari's engine never draws quite the same twice, so it's by how many dots are different.
  const drawnTwice = await difference(page, without, again);
  expect(drawnTwice).toBeLessThan(0.0005);
  expect(await difference(page, without, withValues)).toBeGreaterThan(0.002);
  await expect(cards(page).first()).toContainText('10 of hearts (−1), a face-down card');
});

test('a tap on a button does not reach the table under it', async ({ page }) => {
  await page.clock.install();
  await sitDown(page, '?table&others=0&pace=tap&aids=a,a,o,o,o&shoe=5 6 K A', 1);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await pass(page, 1500);
  // The table waits for a tap now. A tap on an aid isn't one.
  await press(page, page.getByRole('button', { name: 'Show true count' }));
  await pass(page, 1500);
  await expect(running(page)).toHaveText('0');
  await expect(trueCount(page)).toHaveText('0');
  // The one that did it is gone now, and with it the focus. It's somewhere sensible again. In Safari
  // a press never gives a button the focus, so there it had none to lose.
  await page.keyboard.press('Shift');
  if (!isWebKit(page)) {
    expect(await page.evaluate(() => document.activeElement?.className)).toMatch(/moves|key/);
  }
  // One on the button for it is, once.
  await press(page, button(page, 'Next'));
  await pass(page, 1500);
  await expect(running(page)).toHaveText('+1');
  // And so is one on the table itself.
  const { width, height } = page.viewportSize()!;
  await page.mouse.click(width / 2, height * 0.45);
  await pass(page, 1500);
  await expect(running(page)).toHaveText('+2');
});

test('quick taps that were meant for another button are not taken for a play', async ({ page }) => {
  await page.clock.install();
  // Not in the middle, because that could be between two of the buttons that come next.
  const spotOn = async (where: Locator) => {
    const { x, y, width, height } = (await where.boundingBox())!;
    return [x + width * 0.2, y + height / 2] as const;
  };
  /** Taps in one place until the plays are there, and then twice more. */
  const tapOnAndOn = async (spot: readonly [x: number, y: number], apart: number) => {
    let more = 2;
    for (let tap = 0; tap < 60 && more > 0; tap++) {
      if (await page.locator('.key-double[aria-disabled=false]').isVisible()) more -= 1;
      await page.mouse.click(...spot);
      await pass(page, apart);
    }
    expect(more).toBe(0);
  };
  const start = async (address: string) => {
    await sitDown(page, address, 1);
    await press(page, page.getByRole('button', { name: /^Add \$25/ }));
    await pass(page, 1000);
    await holdTheClock(page);
  };
  const doublable = async () => {
    await expect(button(page, 'Double')).toHaveAttribute('aria-disabled', 'false');
    await expect(cards(page).last()).toContainText('11, to play; bet $25');
  };

  // At the slowest pace, for the next card: 5 and 6, against a 6 that has a king under it.
  await start('?table&others=0&pace=tap&shoe=5 6 6 K A 9');
  await press(page, button(page, 'Deal'));
  await pass(page, 1000);
  const spot = await spotOn(button(page, 'Next'));
  await tapOnAndOn(spot, 300);
  await doublable();
  await expect(page.locator('.note')).toHaveText('Tap once more if you meant it.');
  // Once it's been there for a second, a tap in the very same place is a play.
  await pass(page, 500);
  await page.mouse.click(...spot);
  await expect(button(page, 'Next')).toBeVisible();
  await page.clock.resume();

  // At full speed, on the spot where Deal was. On a phone that's where Double comes.
  await start('?table&others=0&pace=full&shoe=5 6 6 K A 9');
  await tapOnAndOn(await spotOn(button(page, 'Deal')), 350);
  await doublable();
});

test('someone who keeps pressing Hit gets a card every time it can be had', async ({ page }) => {
  await page.clock.install();
  await sitDown(page, '?table&others=0&pace=full&shoe=2 6 2 K 2 2 3 3 2', 1);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  const hit = button(page, 'Hit');
  for (let wait = 0; wait < 30; wait++) {
    if ((await hit.getAttribute('aria-disabled')) === 'false') break;
    await pass(page, 200);
  }
  await holdTheClock(page);
  const { x, y, width, height } = (await hit.boundingBox())!;
  for (let presses = 0; presses < 7; presses++) {
    await page.mouse.click(x + width / 2, y + height / 2);
    await pass(page, 500);
  }
  await pass(page, 1000);
  // A card takes 0.7 seconds, so every other press comes too early. The rest all count.
  await expect(cards(page).last()).toContainText('14, to play');
});

test('a second quick tap or a stray Enter does not answer a check or skip what comes of it', async ({
  page,
}) => {
  await page.clock.install();
  await sitDown(page, `?table&others=0&pace=tap&${FOR_THE_COUNT}&shoe=10 10 9 7`, 1);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await holdTheClock(page);
  await press(page, button(page, 'Deal'));
  const nextUntil = async (there: Locator, next: () => Promise<void>) => {
    for (let more = 0; more < 12; more++) {
      await pass(page, 800);
      if (await there.isVisible()) return;
      await next();
    }
  };
  await nextUntil(button(page, 'Stand'), () => press(page, button(page, 'Next')));
  await pass(page, 800);
  await press(page, button(page, 'Stand'));
  // Hurrying through the end of the hand, by keyboard on a desktop.
  await nextUntil(question(page), () =>
    isPhone(page) ? press(page, button(page, 'Next')) : page.keyboard.press('Enter'),
  );
  await expect(question(page)).toBeVisible();
  if (isPhone(page)) {
    const done = page.getByRole('button', { name: /^That’s it/ });
    const { x, y, width, height } = (await done.boundingBox())!;
    for (let tap = 0; tap < 3; tap++) {
      await page.touchscreen.tap(x + width / 2, y + height / 2);
      await pass(page, 150);
    }
  } else {
    // Whatever was pressed so far, nobody has answered yet.
    await page.keyboard.press('Enter');
    await pass(page, 800);
    await expect(page.locator('.verdict')).toBeEmpty();
    // The box already says 0. Typing it is what makes it an answer.
    await page.keyboard.type('0');
    for (let press = 0; press < 3; press++) await page.keyboard.press('Enter');
    await pass(page, 450);
  }
  // It's −2, so the cards come back, and they're still coming.
  await expect(page.getByRole('list', { name: 'The cards again' })).toBeVisible();
  await expect(button(page, 'Show them all')).toBeVisible();
});

test('Tab goes to every button, and all the way around', async ({ page }) => {
  await sitDown(page, '?table&others=0&pace=full&checks=never&aids=o,o,o,o,o&shoe=8 A 8 6');
  const around = async () => {
    const all = await page
      .getByRole('button')
      .evaluateAll((every) => every.map((one) => one.textContent));
    const reached = new Set<string | null>();
    // Twice around, with room for the page itself in between.
    for (let step = 0; step < all.length * 2 + 4; step++) {
      await tab(page);
      reached.add(await page.evaluate(() => document.activeElement?.textContent ?? null));
    }
    expect(all.filter((one) => !reached.has(one))).toEqual([]);
    return all.length;
  };
  const press = async (name: string | RegExp) => {
    const target = page.getByRole('button', { name });
    await expect(target).toHaveAttribute('aria-disabled', 'false');
    for (let step = 0; step < 30; step++) {
      if (await target.evaluate((one) => one === document.activeElement)) break;
      await tab(page);
    }
    await page.keyboard.press('Enter');
  };
  // Three or four chips, two more for the bet, four aids, and the settings.
  expect(await around()).toBeGreaterThanOrEqual(10);
  await press(/^Add \$25/);
  await press(/^Deal/);
  // And so a whole hand can be played with Tab and Enter alone.
  await expect(button(page, 'No insurance')).toHaveAttribute('aria-disabled', 'false');
  await around();
  await press('No insurance');
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
  await around();
  await press('Stand');
  await expect(button(page, /^Same bet/)).toBeVisible();
});

test('holding a phone upright asks to turn it, and the hand waits', async ({ page }, info) => {
  await sitDown(page, '?table&others=2&pace=full&checks=never&shoe=9 8 7 6 5 10 9 8 7');
  const sideways = page.viewportSize()!;
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await expect(cards(page)).toHaveCount(3);
  await page.setViewportSize({ width: 390, height: 844 });
  const prompt = page.getByText('Turn your phone sideways');
  await expect(prompt).toBeVisible();
  await screenshot(page, info, 'upright');
  // Nothing is dealt that can't be seen, and no key plays a hand that can't be seen.
  const before = await page.locator('.table-words').innerText();
  await page.keyboard.press('s');
  await page.waitForTimeout(700);
  expect(await page.locator('.table-words').innerText()).toBe(before);

  await page.setViewportSize(sideways);
  await expect(prompt).toBeHidden();
  await expect(cards(page).nth(2)).toContainText('8 of ');
  await expect(cards(page).nth(2)).toContainText('18, to play');
  await press(page, button(page, 'Stand'));
});

test('a button explains itself when it is held or pointed at, and says why it is off', async ({
  page,
}) => {
  await sitDown(page, '?table&others=0&pace=full&checks=never&shoe=10 10 6 7');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
  const note = page.locator('.note');
  const ask = async (name: string) => {
    if (!isPhone(page)) return button(page, name).hover();
    if (isWebKit(page)) {
      // Nothing can hold a finger down there, so the button is told what it would hear.
      const finger = { pointerType: 'touch', bubbles: true };
      await button(page, name).dispatchEvent('pointerdown', finger);
      // Nobody lets go until this has been read, however slow the page is.
      await expect(note).toHaveText('Take one more card.');
      await button(page, name).dispatchEvent('pointerup', finger);
      await button(page, name).dispatchEvent('click');
      return;
    }
    const { x, y, width, height } = (await button(page, name).boundingBox())!;
    const finger = await page.context().newCDPSession(page);
    const at = [{ x: x + width / 2, y: y + height / 2 }];
    await finger.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at });
    await expect(note).not.toBeEmpty();
    await finger.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  if (isPhone(page) && !isWebKit(page)) {
    // It's gone again once the finger is, so it has to be read while it's there.
    const seen = page.waitForFunction(
      () => document.querySelector('.note')?.textContent === 'Take one more card.',
    );
    await ask('Hit');
    await seen;
  } else {
    await ask('Hit');
    if (!isPhone(page)) await expect(note).toHaveText('Take one more card.');
  }
  // It was only explained, and not played.
  await page.waitForTimeout(500);
  await expect(cards(page).last()).toContainText('16, to play');
  // Reno doubles on 10 or 11 only.
  const double = button(page, 'Double');
  await expect(double).toHaveAttribute('aria-disabled', 'true');
  if (isPhone(page)) await double.tap({ force: true });
  else await double.click({ force: true });
  await expect(note).toHaveText('Here you can only double on 10 or 11.');
  await expect(cards(page).last()).toContainText('16, to play');
});

test('what a button says about itself is never there any longer than it is so', async ({
  page,
}) => {
  const phone = isPhone(page);
  // At its real speed, to be there while the dealer is playing.
  const address = '?table&others=0&pace=full&checks=never&heat=closer&cash=100&shoe=10 10 9 7';
  await sitDown(page, address, 1);
  const note = page.locator('.note');
  const chip = button(page, 'Add $25');
  const [deal, stand] = [page.locator('.key-deal'), page.locator('.key-stand')];
  if (!phone) {
    // The mouse stays where it is, and the keyboard does the rest.
    await deal.hover();
    await expect(note).toHaveText('Put a chip down first.');
    await page.keyboard.press('1');
    await expect(note).toHaveText('Deal the next hand.');
    await chip.hover();
    await expect(note).toHaveText('Add $25 to your bet.');
    await page.keyboard.press('2');
    await expect(note).toHaveText('That’s all you have.');
    await page.keyboard.press('Backspace');
    await expect(note).toHaveText('Add $25 to your bet.');
  }
  await press(page, chip);
  await press(page, deal);
  await press(page, stand);
  // While the dealer plays, a drink has to wait. After that it doesn't.
  if (phone) await button(page, /^Drink/).tap({ force: true });
  else await page.keyboard.press('k');
  const refusal = page.locator(phone ? '.note' : '.lever-note');
  await expect(refusal).toHaveText('Only between hands.');
  await expect(deal).toBeVisible();
  // Nobody is holding it down any more, so what it does isn't said instead.
  await expect(refusal).toHaveText(phone ? HOLD_TO_READ : '');
  if (phone) return;

  // Between two hands, with nothing but a mouse that's already where a chip is about to be.
  await page.reload();
  const { x, y, width, height } = (await chip.boundingBox())!;
  await chip.click();
  await deal.click();
  const notes = await listenToNotes(page);
  await expect(stand).toHaveAttribute('aria-disabled', 'false');
  await stand.click();
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(deal).toBeVisible();
  // Away from it and back.
  await page.mouse.move(x + width / 2, y - 60);
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(note).toHaveText('Add $25 to your bet.');
  const all = await notes();
  expect(all).toContain('Add $25 to your bet.');
  expect(all).not.toContain('That’s all you have.');
});

test('an answer can be flicked or typed, and typing nonsense is not an answer', async ({
  page,
}) => {
  await sitDown(page, `?table&others=0&pace=full&${FOR_THE_COUNT}&shoe=10 10 9 7`);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(question(page)).toBeVisible();
  if (isPhone(page)) {
    const strip = page.getByRole('slider');
    const { x, y, width, height } = (await strip.boundingBox())!;
    const places = await strip.evaluateHandle((row) => {
      const seen = [Math.round(row.scrollLeft)];
      row.addEventListener('scroll', () => seen.push(Math.round(row.scrollLeft)));
      return seen;
    });
    // A finger that pulls the strip two numbers to the right, and lets go.
    if (isWebKit(page)) {
      // No finger there either. The strip still has to stop at a number by itself.
      await strip.evaluate((row) => row.scrollBy({ left: -130, behavior: 'smooth' }));
    } else {
      const finger = await page.context().newCDPSession(page);
      const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', by = 0) =>
        finger.send('Input.dispatchTouchEvent', {
          type,
          touchPoints: type === 'touchEnd' ? [] : [{ x: x + width / 2 + by, y: y + height / 2 }],
        });
      await touch('touchStart');
      for (let by = 10; by <= 130; by += 10) {
        await touch('touchMove', by);
        await page.waitForTimeout(16);
      }
      await touch('touchEnd');
    }
    // It goes on by itself for a bit, and then stops with a number exactly in the middle.
    await expect
      .poll(async () => [
        Number(await strip.getAttribute('aria-valuenow')) < 0,
        await places.jsonValue(),
      ])
      .toEqual([true, expect.any(Array)]);
    await page.waitForTimeout(1000);
    const now = await strip.evaluate((row) => {
      const under = [...row.children].find((one) => {
        const [box, whole] = [one.getBoundingClientRect(), row.getBoundingClientRect()];
        return Math.abs(box.x + box.width / 2 - whole.x - whole.width / 2) < 2;
      });
      return { inTheMiddle: under?.textContent, answer: row.getAttribute('aria-valuetext') };
    });
    expect(now.inTheMiddle).toBe(now.answer);
    // The last bit is easier with a tap on a number, or on the buttons beside them.
    await strip.getByText('−2', { exact: true }).tap();
    await button(page, 'Lower').tap();
    await expect(strip).toHaveAttribute('aria-valuenow', '-3');
    await button(page, 'Higher').tap();
    await expect(strip).toHaveAttribute('aria-valuenow', '-2');
    await button(page, 'That’s it: −2').tap();
  } else {
    // One Enter too many, meant for the last card, isn't an answer of 0.
    await page.keyboard.press('Enter');
    await expect(page.locator('.problem')).toContainText('If it’s 0, type 0.');
    await page.keyboard.type('two');
    await page.keyboard.press('Enter');
    await expect(page.locator('.problem')).toContainText('Type a whole number');
    await expect(question(page)).toBeVisible();
    // Clicking somewhere else doesn't stop anybody from typing.
    await page.locator('.table-picture').click({ position: { x: 300, y: 600 } });
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('-2');
    await page.keyboard.press('Enter');
  }
  await expectVerdict(page, 'Right. It’s −2.');
});

test('decks left are answered in half decks, with the tray in sight', async ({ page }, info) => {
  await sitDown(page, '?table&others=0&pace=full&checks=every-hand&seed=5&shoe=10 10 9 7');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(question(page)).toHaveText('How many decks are left?');
  if (isPhone(page)) {
    const strip = page.getByRole('slider');
    for (const half of ['½', '1', '1½']) await strip.getByText(half, { exact: true }).tap();
    await expect(strip).toHaveAttribute('aria-valuenow', '1.5');
    await screenshot(page, info, 'decks-left');
    await button(page, 'That’s it: 1½').tap();
  } else {
    await page.keyboard.type('1.5');
    await screenshot(page, info, 'decks-left');
    await page.keyboard.press('Enter');
  }
  // 99 cards are two decks. There are no cards to go through, so the way on is there at once.
  const verdict = 'It’s 2, and you said 1½. The tray holds hardly any cards yet.';
  await expectVerdict(page, verdict);
  // It comes where the last tap was, so the second half of a double tap doesn't count.
  await page.waitForTimeout(300);
  await press(page, button(page, 'Next hand'));
  await expect(button(page, /^Same bet/)).toBeVisible();
});

test('everything is read out once, and only after it can be seen', async ({ page }) => {
  await sitDown(page, '?table&others=1&pace=full&checks=never&aids=g,a,g,g,g&shoe=5 K 9 6 8 7 10');
  const says = page.locator('.says');
  await says.evaluate((region) => {
    const heard: string[] = [];
    Object.assign(window, { heard });
    new MutationObserver(() => heard.push(region.textContent)).observe(region, {
      childList: true,
      subtree: true,
    });
  });
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(button(page, /^Same bet/)).toBeVisible();
  // The last thing that happens is the other player's next bet, and nobody reads that out.
  await expect(cards(page).filter({ hasText: /^Seat 2: bet/ })).toHaveCount(1);
  const heard = await page.evaluate(() => (window as unknown as { heard: string[] }).heard);
  // Each thing when it happens: the cards and the choice, how it came out, and what's next.
  expect(heard).toHaveLength(3);
  expect(heard[1]).toMatch(/^The dealer turns over a 7\. .*You \w+ \$25/);
  expect(heard[2]).toMatch(/^Place your bet\./);
  expect(heard[0]).toMatch(
    /^Bet: \$25\. Seat 2: 5\. You: king\. Dealer: 9\. Seat 2: 6\. You: 8\. Dealer: a face-down card\./,
  );
  // Nothing else on the page speaks up by itself.
  await expect(onTheTable(page)).not.toHaveAttribute('aria-live');
  await expect(page.locator('[role=status], [role=alert], [aria-live]')).toHaveCount(1);
});

test('a player who has lost everything can take more chips and play on', async ({ page }) => {
  await sitDown(page, '?table&others=0&pace=full&checks=never&cash=25&shoe=10 10 6 10 K');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Hit'));
  await press(page, button(page, /Take \$25/));
  await expect(page.locator('.cash')).toHaveText('Cash $25');
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await expect(button(page, 'Deal')).toHaveAttribute('aria-disabled', 'false');
});
