import { expect, test, type Locator, type Page } from '@playwright/test';
import { LEVERS, STAGES, type Lever, type Stage } from '../src/heat/heat.ts';
import { DESKTOP, fit, PHONE } from '../src/table/layout.ts';
import {
  CHATTER,
  HOLD_TO_READ,
  LEVER_DETAILS,
  LEVER_NAMES,
  NOT_NOW_WORDS,
} from '../src/ui/game/pit-words.ts';
import { everythingSaid } from '../src/ui/game/testing/everything-said.ts';
import { button, cards, isPhone, press, sitDown } from './at-a-table.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const inAddress = (stage: Stage) => stage.replaceAll(' ', '-');
const picture = (page: Page) => page.locator('.pit-picture');
const words = (page: Page) => page.locator('.pit-words');
const cash = (page: Page) => page.locator('.cash');
/** Alone with the dealer: 19 against 17, twice. */
const TWO_WINS = '10 10 9 7 J J 9 7';

/** Does what a button does: with a finger on a phone, and with its key where there's a keyboard. */
async function use(page: Page, name: string | RegExp, key: string): Promise<void> {
  const target = button(page, name);
  await expect(target).toHaveAttribute('aria-disabled', 'false');
  if (isPhone(page)) await target.tap();
  else {
    // The letter on the button is the one that works.
    if (key.length === 1)
      await expect(target.locator('kbd')).toHaveAttribute('data-sign', key.toUpperCase());
    await page.keyboard.press(key);
  }
}

async function playAHand(page: Page): Promise<void> {
  await use(page, /^Add \$25/, '1');
  await use(page, /^Deal/, 'Enter');
  await use(page, /^Stand/, 's');
}

/** For every two pictures, the share that's clearly lighter or darker in one than in the other. */
async function differences(page: Page, pictures: string[]): Promise<number[]> {
  return page.evaluate(async (images) => {
    const grays = await Promise.all(
      images.map(async (image) => {
        const drawn = new Image();
        drawn.src = `data:image/png;base64,${image}`;
        await drawn.decode();
        const canvas = new OffscreenCanvas(drawn.width, drawn.height);
        const context = canvas.getContext('2d')!;
        context.drawImage(drawn, 0, 0);
        const { data } = context.getImageData(0, 0, drawn.width, drawn.height);
        return Array.from(
          { length: data.length / 4 },
          (_, dot) => 0.3 * data[dot * 4]! + 0.59 * data[dot * 4 + 1]! + 0.11 * data[dot * 4 + 2]!,
        );
      }),
    );
    return grays.flatMap((one, index) =>
      grays.slice(index + 1).map((other) => {
        const clearly = one.filter((gray, dot) => Math.abs(gray - other[dot]!) > 40).length;
        return clearly / one.length;
      }),
    );
  }, pictures);
}

test('every stage can be told from the others by looking, without any color or words', async ({
  page,
}, info) => {
  const pictures: string[] = [];
  for (const stage of STAGES) {
    await sitDown(
      page,
      `?table&others=4&checks=never&motion=reduced&seed=3&heat=${inAddress(stage)}`,
    );
    await expect(picture(page)).toHaveAttribute('data-stage', inAddress(stage));
    await screenshot(page, info, `heat-${inAddress(stage)}`);
    // Only the picture, and not the words beside it.
    await page.addStyleTag({ content: '.pit-words { visibility: hidden }' });
    pictures.push((await picture(page).screenshot()).toString('base64'));
  }
  const all = await differences(page, pictures);
  expect(all).toHaveLength(10);
  expect(Math.min(...all)).toBeGreaterThan(0.03);
});

test('each lever works with the controls of this window, and shows what it did', async ({
  page,
}, info) => {
  const problems = await sitDown(
    page,
    `?table&others=1&pace=full&checks=never&seed=3&heat=on-the-phone&cash=500&shoe=10 10 J J 9 8 5 5`,
  );
  await expect(picture(page)).toHaveAttribute('data-stage', 'on-the-phone');

  await use(page, /^Tip \$25/, 't');
  await expect(cash(page)).toHaveText('Cash $475');
  await expect(picture(page)).toHaveAttribute('data-stage', 'at-the-table');
  await expect(words(page)).toHaveText(/^The dealer vouches for you\. Gus hangs up\./);

  await use(page, /^Drink/, 'k');
  await expect(words(page)).toHaveText('Here’s your drink, and a stranger. That helps a little.');
  await expect(button(page, /^Drink/)).toHaveAttribute('aria-disabled', 'true');
  await expect(cash(page)).toHaveText('Cash $475');

  // The hand goes on without the player, and the stranger talks through it.
  await use(page, /^Sit out/, 'o');
  await expect(words(page)).toHaveText(/^“.+”$/);
  expect(CHATTER.map((line) => `“${line}”`)).toContain(await words(page).textContent());
  await screenshot(page, info, 'heat-chatter');
  await expect(cards(page).last()).toContainText('Seat 2');
  await expect(cards(page)).toHaveCount(2);
  await expect(button(page, /^Sit out/)).toHaveAttribute('aria-disabled', 'true');
  await expect(button(page, /^Sit out/)).toHaveAttribute('aria-disabled', 'false');
  await expect(cash(page)).toHaveText('Cash $475');
  await expect(page.locator('.plate-running-count b')).not.toHaveText('0');

  await use(page, /^Walk away/, 'w');
  const end = page.getByRole('region', { name: 'You walk away' });
  await expect(end).toContainText('You have $475, down $25.');
  await screenshot(page, info, 'heat-walked');
  await expect(page.locator('.levers, .pit')).toHaveCount(0);
  // The next table knows some of it already.
  await page.waitForTimeout(500);
  await press(page, button(page, 'Another table'));
  await expect(cash(page)).toHaveText('Cash $475');
  await expect(picture(page)).not.toHaveAttribute('data-stage', 'elsewhere');
  expect(problems).toEqual([]);
});

test('each lever says what it does, and why it can’t be used, to whoever asks', async ({
  page,
}) => {
  await sitDown(
    page,
    '?table&others=1&pace=full&checks=never&heat=closer&cash=50&shoe=10 10 J J 9 8',
  );
  const explained = page.locator(isPhone(page) ? '.note' : '.lever-note');
  /** Points at it, or holds it down on a phone. */
  const ask = async (lever: Lever) => {
    const target = button(page, new RegExp(`^${LEVER_NAMES[lever]}`));
    if (!isPhone(page)) {
      await target.hover();
      return () => page.mouse.move(700, 300);
    }
    await target.dispatchEvent('pointerdown', { pointerType: 'touch', bubbles: true });
    return () => target.dispatchEvent('pointerup', { pointerType: 'touch', bubbles: true });
  };
  const says = async (lever: Lever, words: string) => {
    const stop = await ask(lever);
    await expect(explained).toHaveText(words);
    const target = button(page, new RegExp(`^${LEVER_NAMES[lever]}`));
    await expect(target).toHaveAccessibleDescription(words);
    await stop();
    await expect(explained).not.toHaveText(words);
  };
  for (const lever of LEVERS) await says(lever, LEVER_DETAILS[lever]);
  await use(page, /^Tip/, 't');
  await use(page, /^Drink/, 'k');
  await says('tip', NOT_NOW_WORDS['needs the cash']);
  await says('drink', NOT_NOW_WORDS['still has one']);
  if (isPhone(page)) return;
  // Its key says so too.
  await page.keyboard.press('k');
  await expect(explained).toHaveText(NOT_NOW_WORDS['still has one']);
});

test('somebody who does nothing about the phone is thrown out with their cash, and sits down again', async ({
  page,
}, info) => {
  const problems = await sitDown(
    page,
    `?table&others=0&pace=full&checks=never&heat=on-the-phone&shoe=${TWO_WINS}`,
  );
  await playAHand(page);
  await expect(words(page)).toHaveText('One more hand and you’re out. Tip, drink or walk, now.');
  await expect(page.locator('.says')).toContainText('One more hand and you’re out.');
  await playAHand(page);

  const end = page.getByRole('region', { name: 'You’re out' });
  await expect(end).toContainText('You keep all of your cash: $2,050, up $50.');
  await expect(end.locator('.pit-picture')).toBeVisible();
  await screenshot(page, info, 'heat-thrown-out');
  // The way on has the focus, so one key is enough. A stray one right away doesn't count.
  const next = button(page, 'Come back another night');
  await expect(next).toBeFocused();
  await page.waitForTimeout(500);
  if (isPhone(page)) await next.tap();
  else await page.keyboard.press('Enter');

  await expect(end).toHaveCount(0);
  await expect(cash(page)).toHaveText('Cash $2,050');
  // They're remembered, and there's a table to play at.
  await expect(words(page)).toHaveText(/^“Welcome back\.”/);
  await use(page, /^Add \$25/, '1');
  await use(page, /^Deal/, 'Enter');
  await expect(cards(page)).not.toHaveCount(0);
  expect(problems).toEqual([]);
});

test('the last warning has a picture of its own, and points at the levers until one is used', async ({
  page,
}, info) => {
  await sitDown(
    page,
    `?table&others=0&pace=full&checks=never&motion=reduced&heat=on-the-phone&shoe=${TWO_WINS}`,
  );
  // Only the pictures. On a phone the words are on top of them.
  await page.addStyleTag({ content: '.pit-words { visibility: hidden }' });
  const onThePhone = (await picture(page).screenshot()).toString('base64');
  await playAHand(page);
  await expect(words(page)).toHaveText(/^One more hand and you’re out\./);
  const nearlyOut = (await picture(page).screenshot()).toString('base64');
  expect((await differences(page, [onThePhone, nearlyOut]))[0]).toBeGreaterThan(0.03);

  const edge = () =>
    page.locator('.key-tip').evaluate((key) => parseFloat(getComputedStyle(key).borderTopWidth));
  expect(await edge()).toBeGreaterThan(2);
  await page.addStyleTag({ content: '.pit-words { visibility: visible !important }' });
  await screenshot(page, info, 'heat-last-warning');
  // On a desktop pointing at one explains it. On a phone somebody has to say so.
  const hint = page.getByText(HOLD_TO_READ);
  await expect(hint).toHaveCount(isPhone(page) ? 1 : 0);
  await use(page, /^Tip/, 't');
  await use(page, /^Drink/, 'k');
  await expect(hint).toHaveCount(0);
  // At the table he's near enough for that too. Farther away they look like any other button, and
  // before he comes closer nobody needs to read about them.
  for (const [stage, urgent, needed] of [
    ['at-the-table', true, true],
    ['closer', false, true],
    ['glancing', false, false],
  ] as const) {
    await sitDown(page, `?table&others=0&checks=never&heat=${stage}`);
    expect([stage, (await edge()) > 2]).toEqual([stage, urgent]);
    await expect(hint).toHaveCount(isPhone(page) && needed ? 1 : 0);
  }
});

test('the pit boss can be switched off and on, and the table is then what it was without one', async ({
  page,
}) => {
  await sitDown(page, '?table&others=2&checks=never&seed=3&heat=closer');
  const name = page.getByRole('heading', { name: 'The Long Count' });
  const inThePit = page.locator('.levers .key, .pit');
  await expect(inThePit).toHaveCount(5);
  const set = async (choice: 'Watching' | 'Off') => {
    await press(page, button(page, 'Settings'));
    await page.getByRole('radiogroup', { name: 'Pit boss' }).getByLabel(choice).check();
    await press(page, button(page, 'Done'));
  };
  await set('Off');
  await expect(inThePit).toHaveCount(0);
  const off = await name.boundingBox();
  if (!isPhone(page)) {
    // Its key does nothing either.
    await page.keyboard.press('w');
    await page.keyboard.press('t');
    await expect(cash(page)).toHaveText('Cash $2,000');
  }
  await set('Watching');
  await expect(inThePit).toHaveCount(5);
  await expect(picture(page)).toHaveAttribute('data-stage', 'closer');

  // A table that never had one looks the same as this one did.
  await sitDown(page, '?table&others=2&checks=never&seed=3&heat=off');
  await expect(inThePit).toHaveCount(0);
  expect(await name.boundingBox()).toEqual(off);
  expect(off!.width).toBeGreaterThan(40);
});

test('the next table has everything the way the player set it at the last one', async ({
  page,
}) => {
  // Everything starts out as something else.
  await sitDown(page, '?table&others=0&pace=full&checks=never&aids=a,a,g,g,g&heat=closer&seed=5');
  const set = async (choices: Record<string, string>) => {
    await press(page, button(page, 'Settings'));
    for (const [name, choice] of Object.entries(choices)) {
      const group = page.getByRole('radiogroup', { name });
      await group.getByLabel(choice, { exact: true }).check();
    }
    await press(page, button(page, 'Done'));
  };
  await set({ 'Running count': 'Off', 'True count': 'Always', 'Dealing speed': 'Tap' });
  await press(page, button(page, /^Walk away/));
  // Even here. With the pit boss switched off there's nobody to walk away from.
  await set({ 'Pit boss': 'Off', 'Count checks': 'Every hand' });
  await press(page, button(page, 'Another table'));

  await expect(button(page, 'Deal')).toBeVisible();
  await expect(page.locator('.plate-true-count')).toHaveCount(1);
  await expect(page.locator('.plate-running-count')).toHaveCount(0);
  await expect(page.locator('.levers .key, .pit')).toHaveCount(0);
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  // Nothing comes without a tap. At any other speed there'd be no button for that.
  const next = button(page, 'Next');
  const stand = button(page, 'Stand');
  const question = page.getByRole('heading', { level: 2 });
  await expect(next).toBeVisible();
  /** Taps until this is there. */
  const tapUntil = (what: Locator) =>
    expect(async () => {
      // It can go away right after it's been seen. Then a click would wait for it, and never end.
      if (await next.isVisible()) await next.dispatchEvent('click', {}, { timeout: 200 });
      await expect(what).toBeVisible({ timeout: 100 });
    }).toPass({ intervals: [50], timeout: 60_000 });
  await tapUntil(stand);
  await press(page, stand);
  await tapUntil(question);
  await expect(question).toHaveText(/^(What’s the|How many)/);
});

test('the pit boss of each town has a picture and words of their own, to the very end', async ({
  page,
}) => {
  const pictures: string[] = [];
  for (const [town, name] of [
    ['reno', 'Gus'],
    ['hot-springs', 'Dub'],
    ['las-vegas', 'Mr. Pruitt'],
  ] as const) {
    await sitDown(
      page,
      `?table&town=${town}&others=0&pace=full&checks=never&heat=on-the-phone&motion=reduced&shoe=${TWO_WINS}`,
    );
    await expect(words(page)).toContainText(name);
    const shown = [(await picture(page).locator('svg').last().innerHTML()).length];
    await playAHand(page);
    await expect(words(page)).toHaveText(/^One more hand/);
    await playAHand(page);
    const end = page.getByRole('region', { name: 'You’re out' });
    await expect(end).toContainText(`${name} hangs up`);
    shown.push((await end.locator('.pit-picture svg').last().innerHTML()).length);
    pictures.push(shown.join());
  }
  // Each is drawn differently, so no two have the same amount of ink.
  expect(new Set(pictures.map((shown) => shown.split(',')[0])).size).toBe(3);
  expect(new Set(pictures.map((shown) => shown.split(',')[1])).size).toBe(3);
});

test('the pit boss has a place of their own in every window, and all of their words fit', async ({
  page,
}) => {
  const windows = isPhone(page)
    ? [
        { width: 932, height: 430 },
        { width: 844, height: 390 },
        { width: 844, height: 340 },
        { width: 667, height: 375 },
        { width: 568, height: 320 },
      ]
    : [
        { width: 1440, height: 900 },
        { width: 1024, height: 768 },
      ];
  const layout = isPhone(page) ? PHONE : DESKTOP;
  const everything = [
    ...everythingSaid().map(({ text }) => text),
    ...CHATTER.map((line) => `“${line}”`),
  ];
  await sitDown(page, '?table&others=4&checks=never&seed=3&heat=closer');
  // Letters aren't equally wide on every kind of computer, so everything has to fit with some to spare.
  await page.addStyleTag({
    content: '.pit-words, .note, .lever-note { letter-spacing: 0.02em !important }',
  });
  for (const window of windows) {
    await page.setViewportSize(window);
    const canvas = page.locator('canvas').first();
    await expect(canvas).toHaveCSS('width', `${window.width}px`);
    // Two of them are equally wide, and until this is so everything is still laid out for the other.
    await expect(canvas).toHaveCSS('height', `${window.height}px`);
    await page.waitForTimeout(200);
    const cutOff = await words(page).evaluate(
      (place, texts) => {
        const before = place.textContent;
        const wrong = texts.filter((text) => {
          place.textContent = text;
          return (
            place.scrollHeight > place.clientHeight + 1 || place.scrollWidth > place.clientWidth + 1
          );
        });
        place.textContent = before;
        return wrong;
      },
      [...new Set(everything)],
    );
    expect([window.width, window.height, ...cutOff]).toEqual([window.width, window.height]);

    // What a lever does is explained somewhere else, and has to be there in full too.
    const explained = page.locator(isPhone(page) ? '.note' : '.lever-note');
    const tooLow = await explained.evaluate(
      (place, texts) => {
        const [before, bar] = [place.textContent, document.querySelector('.levers .key')!];
        const wrong = texts.filter((text) => {
          place.textContent = text;
          const { top, bottom } = place.getBoundingClientRect();
          const most = place.matches('.note')
            ? document.documentElement.clientHeight
            : bar.getBoundingClientRect().top;
          return bottom > most + 0.5 || top < 0;
        });
        place.textContent = before;
        return wrong;
      },
      [...Object.values(LEVER_DETAILS), ...Object.values(NOT_NOW_WORDS), HOLD_TO_READ],
    );
    expect([window.width, window.height, ...tooLow]).toEqual([window.width, window.height]);

    const [pit, ...buttons] = await page.locator('.pit, .key').evaluateAll((all) =>
      all
        .toSorted((one) => (one.classList.contains('pit') ? -1 : 0))
        .map((one) => {
          const { left, top, right, bottom } = one.getBoundingClientRect();
          return { name: one.textContent, left, top, right, bottom };
        }),
    );
    const over = buttons.filter(
      (one) =>
        one.left < pit!.right &&
        one.right > pit!.left &&
        one.top < pit!.bottom &&
        one.bottom > pit!.top,
    );
    expect(over.map(({ name }) => name)).toEqual([]);
    // No card ever comes there: src/table/layout.test.ts tries a thousand mixes of hands.
    const [free] = layout.keptFree.notes;
    const { scale, x } = fit(layout, window);
    expect(pit!.left).toBeGreaterThanOrEqual(x + free!.x * scale - 0.6);
    expect(pit!.right).toBeLessThanOrEqual(x + (free!.x + free!.w) * scale + 0.6);
    expect(pit!.top).toBeGreaterThanOrEqual(free!.y * scale - 0.6);
    expect(pit!.bottom).toBeLessThanOrEqual(window.height);
  }
});

test('the pit boss walks closer, but only where things may move', async ({ page }) => {
  const takes = async (motion: string) => {
    await sitDown(page, `?table&others=0&checks=never&heat=closer&motion=${motion}`);
    return page.locator('.pit-boss').evaluate((one) => getComputedStyle(one).transitionDuration);
  };
  expect(await takes('full')).toBe('0.9s');
  expect(await takes('reduced')).toBe('0s');
});
