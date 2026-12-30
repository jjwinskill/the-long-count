import { expect, test, type Page } from '@playwright/test';
import { button, cards, hurry, isPhone, press, resizeTo, sitDown } from './at-a-table.ts';

/**
 * Small things around the table that every player sees and no other test looked at. Each of them was
 * found by breaking it: nothing noticed.
 */

// What happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const ONE_HAND = '?table&others=0&pace=full&motion=reduced';

/** Deals a hand that nobody has to decide much about, and stands. */
async function standAt(page: Page, address: string): Promise<void> {
  await sitDown(page, address);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
}

test('the cards that come again after a wrong count wait behind the settings, and look like themselves', async ({
  page,
}) => {
  // Hearts and diamonds are among them wherever they come from, because there are a lot of them.
  await standAt(
    page,
    `${ONE_HAND}&aids=o,o,o,o,o&checks=every-hand&level=2&shoe=2 3 4 5 2 3 4 5 2 3`,
  );
  if (!isPhone(page)) await page.getByRole('textbox').fill('-9');
  else {
    await page.getByRole('slider').focus();
    for (let step = 0; step < 9; step++) await page.keyboard.press('ArrowLeft');
  }
  await press(page, button(page, /^That’s it/));
  const again = page.locator('.again li:not(.again-start)');
  await expect(again).not.toHaveCount(0);
  await press(page, button(page, 'Settings'));
  await expect(page.getByRole('dialog')).toBeVisible();
  const shown = await again.count();
  // Two or three more would have come in this time.
  await page.waitForTimeout(400);
  expect(await again.count()).toBe(shown);
  await press(page, button(page, 'Done'));
  await expect.poll(() => again.count()).toBeGreaterThan(shown);

  await expect(button(page, 'Next hand')).toBeVisible();
  await expect(page.locator('.again-said')).toHaveText(
    'You said −9. Each number is the count after that card.',
  );
  const looks = await again.evaluateAll((all) =>
    all.map((one) => {
      const card = one.querySelector('.again-card')!;
      const [red, , blue] = getComputedStyle(card).color.match(/\d+/g)!.map(Number);
      return { isRed: /[♥♦]/.test(card.textContent), looksRed: red! > blue! + 60 };
    }),
  );
  expect(looks.filter(({ isRed, looksRed }) => isRed !== looksRed)).toEqual([]);
  expect(new Set(looks.map(({ isRed }) => isRed)).size).toBe(2);
});

test('an answer can be changed with the keys, and stays what it is when the window changes', async ({
  page,
}) => {
  await standAt(page, `${ONE_HAND}&checks=every-hand&level=2&shoe=10 10 9 7`);
  if (!isPhone(page)) {
    const box = page.getByRole('textbox');
    await expect(box).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await page.keyboard.press('ArrowUp');
    await expect(box).toHaveValue('2');
    for (let step = 0; step < 3; step++) await page.keyboard.press('ArrowDown');
    await expect(box).toHaveValue('−1');
    return;
  }
  const strip = page.getByRole('slider');
  await strip.focus();
  await page.keyboard.press('PageUp');
  await expect(strip).toHaveAttribute('aria-valuenow', '5');
  await page.keyboard.press('PageDown');
  await page.keyboard.press('PageDown');
  await expect(strip).toHaveAttribute('aria-valuenow', '-5');
  // The numbers have another size there, so the same one is somewhere else.
  await resizeTo(page, { width: 667, height: 375 });
  const inTheMiddle = () =>
    strip.evaluate((row) => {
      const whole = row.getBoundingClientRect();
      const middle = whole.x + whole.width / 2;
      const under = [...row.children].find((one) => {
        const { left, right } = one.getBoundingClientRect();
        return left <= middle && right >= middle;
      });
      return under?.textContent;
    });
  await expect.poll(inTheMiddle).toBe('−5');
  await expect(strip).toHaveAttribute('aria-valuenow', '-5');
});

test('the question about the true count says which way to round, on a desktop', async ({
  page,
}) => {
  await standAt(page, `${ONE_HAND}&checks=every-hand&level=6&seed=1&shoe=2 3 4 5 2 3 4 5 2 3`);
  const question = page.getByRole('heading', { level: 2 });
  await expect(question).toBeVisible();
  // Which one is asked depends on the hand, so it goes on until it's this one.
  for (let hand = 0; hand < 12 && !/true count/.test(await question.innerText()); hand++) {
    if (isPhone(page)) break;
    await page.getByRole('textbox').fill('0');
    await press(page, button(page, /^That’s it/));
    await page.waitForTimeout(150);
    await button(page, 'Show them all')
      .click({ timeout: 500 })
      .catch(() => {});
    await press(page, button(page, 'Next hand'));
    await press(page, page.getByRole('button', { name: /^(Same bet|Add \$25)/ }).last());
    await press(page, button(page, 'Deal'));
    await page.locator('.key-stand[aria-disabled="false"], .key-decline').first().click();
    if (await page.locator('.key-stand[aria-disabled="false"]').isVisible()) {
      await page.locator('.key-stand').click();
    }
    await expect(question).toBeVisible();
  }
  if (isPhone(page)) return;
  await expect(question).toHaveText('What’s the true count?');
  await expect(page.locator('#check-how')).toHaveText(
    'Type a whole number. Round down: 2.5 is 2, and −1.5 is −2.',
  );
});

test('every chip to bet with has a picture of its own', async ({ page }) => {
  await sitDown(page, '?table&others=0');
  const pictures = page.locator('.key-chip canvas');
  await expect(pictures).toHaveCount(isPhone(page) ? 3 : 4);
  const drawn = await pictures.evaluateAll((all) =>
    all.map((one) => (one as HTMLCanvasElement).toDataURL()),
  );
  expect(new Set(drawn).size).toBe(drawn.length);
});

test('the same bet again is never more than there is', async ({ page }) => {
  await sitDown(page, `${ONE_HAND}&checks=never&cash=100&shoe=10 10 6 10`);
  for (let chips = 0; chips < 3; chips++) await press(page, button(page, 'Add $25'));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  // $75 is gone, and $25 is left.
  const again = button(page, /^Same bet/);
  await expect(again).toContainText('$25');
  await press(page, again);
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toContainText('bet $25');
});

test('the play advice says which count it goes by', async ({ page }) => {
  await sitDown(page, `${ONE_HAND}&town=las-vegas&checks=never&aids=a,a,a,a,a&shoe=10 10 6 7`);
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  // A phone has no room for that on the advice itself.
  await expect(page.locator(isPhone(page) ? '.money .note' : '.plate-play-advice')).toContainText(
    '16 against 10: stand from true 0',
  );
});

test('the play advice never lies on a play, whatever it says', async ({ page }) => {
  const windows = isPhone(page)
    ? [
        { width: 844, height: 390 },
        { width: 667, height: 375 },
        { width: 568, height: 320 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 540 },
      ];
  // A pair that's hit or split, and that can be stood on at another count. Nothing it says is longer.
  await sitDown(
    page,
    `${ONE_HAND}&town=reno&checks=never&aids=a,a,a,a,a&pit=on&shoe=6 2 6 9 5 5 10 10`,
  );
  await press(page, page.getByRole('button', { name: /^Add \$25/ }));
  await press(page, button(page, 'Deal'));
  const advice = page.locator('.plate-play-advice');
  await expect(advice).toContainText('Hit or Split');
  await expect(button(page, 'Split')).toHaveAttribute('aria-disabled', 'false');
  for (const window of windows) {
    await resizeTo(page, window);
    const plate = (await advice.boundingBox())!;
    for (const name of ['Hit', 'Stand', 'Double', 'Split', 'Settings', 'Mute the sound']) {
      const box = (await button(page, name).boundingBox())!;
      const isApart =
        box.y >= plate.y + plate.height - 0.5 ||
        box.y + box.height <= plate.y + 0.5 ||
        box.x >= plate.x + plate.width - 0.5 ||
        box.x + box.width <= plate.x + 0.5;
      expect([window.width, name, isApart]).toEqual([window.width, name, true]);
    }
    // And none of it is cut off.
    const fits = await advice.evaluate((one) => one.scrollHeight <= one.clientHeight + 1);
    expect([window.width, fits]).toEqual([window.width, true]);
  }
});

test('on a phone, whoever sits down for the first time is told how to bet, until they have', async ({
  page,
}) => {
  test.skip(!isPhone(page), 'The hint on a desktop has a test of its own.');
  await page.addInitScript(hurry, 5);
  const note = page.locator('.money .note');
  // At the first real table, where it's matchsticks, and at any other.
  for (const [address, piece, chip] of [
    ['?story=1&straight&pace=full&motion=reduced', 'matchstick', /^Add 1 matchstick/],
    [ONE_HAND, 'chip', /^Add \$25/],
  ] as const) {
    await page.goto(address);
    if (piece === 'matchstick') {
      await expect(button(page, 'Sit down')).toBeVisible();
      // A press right away doesn't count, on purpose.
      await page.waitForTimeout(150);
      await press(page, button(page, 'Sit down'));
    }
    await expect(note).toHaveText(`Tap a ${piece} to bet.`);
    await expect(note).toBeInViewport({ ratio: 1 });
    await press(page, button(page, chip));
    await expect(note).toHaveText('More of them, or Deal.');
    await press(page, button(page, 'Deal'));
    await expect(note).not.toContainText('Deal');
  }
});

test('a button that turns up under the mouse leaves the hint alone until somebody points at it', async ({
  page,
}) => {
  test.skip(isPhone(page), 'There’s no mouse on a phone.');
  await sitDown(page, ONE_HAND);
  const { x, y, width, height } = (await button(page, 'Deal').boundingBox())!;
  const note = page.locator('.bar .note');
  const hint = 'To bet, click a chip or press 1.';
  // The mouse is where the button will be, as it is for whoever has just clicked “Sit down” there.
  await page.mouse.move(5, 5);
  await page.reload();
  await page.mouse.move(x + width / 2, y + height / 2);
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(note).toHaveText(hint);
  await page.waitForTimeout(400);
  await expect(note).toHaveText(hint);
  // One small move is enough, because then it’s meant.
  await page.mouse.move(x + width / 2 + 4, y + height / 2);
  await expect(note).toHaveText('Put a chip down first.');
  await page.mouse.move(5, 5);
  await expect(note).toHaveText(hint);
});

test('after a click on a chip, Enter deals and doesn’t bet another one', async ({ page }) => {
  test.skip(isPhone(page), 'There’s no keyboard on a phone.');
  await sitDown(page, `${ONE_HAND}&checks=never&shoe=10 10 6 7`);
  // Somebody who was at another button with the keyboard, and then takes the mouse.
  await button(page, 'Add $100').focus();
  await button(page, 'Add $25').click();
  await expect(page.locator('.cash')).toHaveText('Cash $1,975');
  await page.keyboard.press('Enter');
  await expect(button(page, 'Stand')).toHaveAttribute('aria-disabled', 'false');
  await expect(page.locator('.cash')).toHaveText('Cash $1,975');
});

test('what helps on a desktop is as far apart as the buttons beside it', async ({ page }) => {
  test.skip(isPhone(page), 'On a phone it’s one below the other.');
  await sitDown(page, `${ONE_HAND}&aids=a,a,a,a,a`);
  const gaps = await page
    .locator('.around-desktop .plates, .around-desktop .moves')
    .evaluateAll((all) => all.map((one) => parseFloat(getComputedStyle(one).columnGap)));
  expect(gaps).toHaveLength(2);
  expect(gaps[0]).toBeGreaterThan(4);
  expect(gaps[0]).toBeCloseTo(gaps[1]!, 1);
});
