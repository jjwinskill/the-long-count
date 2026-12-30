import { expect, test, type Page } from '@playwright/test';
import { button, cards, isPhone, press, resizeTo, sitDown } from './at-a-table.ts';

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
  await expect(page.locator('.plate-play-advice')).toContainText(
    '16 against 10: stand from true 0',
  );
});
