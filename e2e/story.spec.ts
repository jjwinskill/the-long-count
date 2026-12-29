import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { screenshot } from './screenshot.ts';

/** Longer than a new line, or a question, needs before it takes a press. */
const A_MOMENT = 900;

/** Opens one of the story's screens, and collects anything that goes wrong on the page. */
async function open(page: Page, address: string): Promise<string[]> {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  await page.goto(`?${address}`);
  await expect(page.getByRole('main')).toBeVisible();
  return problems;
}

/** The line that's up, with who says it, as a screen reader has it. */
const said = (page: Page) => page.locator('.scene-line');
const replies = (page: Page) => page.getByRole('group', { name: 'What do you say?' });
const isPhone = (info: TestInfo) => info.project.name === 'phone';

/** Waits until whatever fades in has done so, and a new size has been taken in. */
const settled = (page: Page) =>
  page.evaluate(async () => {
    const frame = () => new Promise((done) => requestAnimationFrame(done));
    await frame();
    await frame();
    const fading = document
      .getAnimations()
      .filter((animation) => animation.effect!.getTiming().iterations !== Infinity)
      .filter((animation) => (animation as CSSAnimation).animationName === 'fade-in');
    await Promise.all(fading.map((animation) => animation.finished));
  });

/** Presses on the picture itself, well away from any button. */
async function press(page: Page, info: TestInfo): Promise<void> {
  const { width, height } = page.viewportSize()!;
  if (isPhone(info)) await page.touchscreen.tap(width / 2, height * 0.3);
  else await page.mouse.click(width / 2, height * 0.3);
}

/** Every button on the page, with where it is. */
const buttons = (page: Page) =>
  page.getByRole('button').evaluateAll((all) =>
    all.map((button) => {
      const { left, top, right, bottom } = button.getBoundingClientRect();
      return { text: button.textContent, left, top, right, bottom };
    }),
  );

test('a scene plays from its first line to its last', async ({ page }, info) => {
  const problems = await open(page, 'scene=opening&name=Casey&motion=reduced');
  const heard: string[] = [];
  /** Where the scene is, from its address, or null once it's over. */
  const at = () => new URL(page.url()).searchParams.get('at');
  await expect.poll(at).toBe('1.1');
  for (let line = 0; line < 60 && at(); line++) {
    const now = at();
    const asking = await replies(page).isVisible();
    if (!asking) heard.push((await said(page).textContent())!);
    await page.waitForTimeout(A_MOMENT);
    if (!asking) await press(page, info);
    else if (isPhone(info)) await replies(page).getByRole('button').first().tap();
    else await page.keyboard.press('1');
    await expect.poll(at).not.toBe(now);
  }
  expect(heard[0]).toContain('The first week of March, 1964');
  expect(heard).toContain('Earl Tackett: Casey. That’s what you’re going with?');
  expect(heard).toContain('Earl Tackett: Good. I’d hate to teach the wrong stranger.');
  expect(heard.at(-1)).toContain('You can’t afford money yet.');
  await expect(page.getByRole('heading', { name: 'The Long Count, scene by scene' })).toBeVisible();
  expect(problems).toEqual([]);
});

test('a scene can be skipped whole', async ({ page }, info) => {
  await open(page, 'scene=opening');
  await expect(said(page)).toContainText('Hot Springs');
  if (isPhone(info)) await page.getByRole('button', { name: /Skip scene/ }).tap();
  else {
    // Once is a slip of the finger, and going on forgets it.
    await page.keyboard.press('Escape');
    await expect(page.getByRole('status')).toHaveText('Press Escape again to skip the scene.');
    await page.waitForTimeout(A_MOMENT);
    await page.keyboard.press('Space');
    await expect(said(page)).toContainText('The barber gave you');
    await page.keyboard.press('Escape');
    await expect(said(page)).toContainText('The barber gave you');
    await page.keyboard.press('Escape');
  }
  await expect(page.getByRole('heading', { name: 'The Long Count, scene by scene' })).toBeVisible();
  await expect(page.getByText('It carries on from there')).toHaveCount(0);
});

test('a scene that’s left is picked up again at the same line', async ({ page }, info) => {
  await open(page, 'scene=opening&at=2.4&name=Casey');
  await page.waitForTimeout(A_MOMENT);
  await replies(page).getByRole('button', { name: 'And who are you?' }).click();
  const line = /Earl Tackett\. I used to deal cards for a living/;
  await expect(said(page)).toContainText(line);

  // Closing the page, or a phone doing it for you.
  await page.reload();
  await expect(said(page)).toContainText(line);

  // Leaving, and coming back from somewhere else.
  await page.getByRole('button', { name: 'Leave' }).click();
  await page.getByRole('link', { name: /Earl’s kitchen/ }).click();
  await expect(said(page)).toContainText(line);
  await page.waitForTimeout(A_MOMENT);
  await press(page, info);
  await expect(said(page)).toContainText('Thirty-one years');
});

test('the second half of a double tap never skips a line', async ({ page }, info) => {
  await open(page, 'scene=opening&at=2.1');
  await expect(said(page)).toContainText('You’re late');
  await page.waitForTimeout(A_MOMENT);
  // One straight after the other, so that a slow computer can't turn it into two taps.
  await press(page, info);
  await press(page, info);
  await page.waitForTimeout(A_MOMENT);
  await expect(said(page)).toContainText('Mind the chair');
  // One at a time still works.
  await press(page, info);
  await expect(said(page)).toContainText('what you’re going with');
});

test('a tap meant for the line before never picks a reply', async ({ page }, info) => {
  await open(page, 'scene=opening&at=2.4');
  await page.waitForTimeout(A_MOMENT);
  const { x, y, width, height } = (await replies(page).getByRole('button').last().boundingBox())!;
  await page.goto('?scene=opening&at=2.3');
  await expect(said(page)).toContainText('what you’re going with');
  await page.waitForTimeout(A_MOMENT);
  // A double tap where the last reply is about to be.
  const tap = () =>
    isPhone(info)
      ? page.touchscreen.tap(x + width / 2, y + height / 2)
      : page.mouse.click(x + width / 2, y + height / 2);
  await tap();
  await expect(replies(page)).toBeVisible();
  await tap();
  await page.waitForTimeout(A_MOMENT);
  await expect(replies(page)).toBeVisible();
  await tap();
  await expect(said(page)).toContainText('Earl Tackett. I used to deal');
});

test('a key held down reads one line, and never picks a reply', async ({ page }) => {
  await open(page, 'scene=opening&at=2.2');
  await page.waitForTimeout(A_MOMENT);
  // As a computer does it: one press, then a repeat every 30 milliseconds or so.
  for (let repeat = 0; repeat < 60; repeat++) {
    await page.keyboard.down('Enter');
    await page.waitForTimeout(25);
  }
  await page.keyboard.up('Enter');
  await expect(said(page)).toContainText('what you’re going with');
  await expect(replies(page)).toBeHidden();
});

test('a click with no press before it counts, because it’s all some screen readers send', async ({
  page,
}) => {
  await open(page, 'scene=opening&at=2.3');
  await page.waitForTimeout(A_MOMENT);
  await page.getByRole('button', { name: 'Next' }).dispatchEvent('click');
  await expect(replies(page)).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  await replies(page).getByRole('button').first().dispatchEvent('click');
  await expect(said(page)).toContainText('the wrong stranger');
});

test('on a desktop, the keyboard is enough, and it’s always clear where it is', async ({
  page,
}, info) => {
  test.slow();
  if (isPhone(info)) {
    // A phone has no keys to press, so there it has to show that a finger leaves no outline.
    for (const screen of ['title', 'opening']) {
      await open(page, `scene=${screen}`);
      expect([screen, await outlined(page)]).toEqual([screen, false]);
    }
    return;
  }
  await open(page, 'scene=title');
  expect(await outlined(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByRole('textbox')).toBeFocused();
  expect(await outlined(page)).toBe(true);
  await page.keyboard.type('Casey');
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Hot Springs');
  for (let line = 0; line < 4; line++) {
    await page.waitForTimeout(A_MOMENT);
    expect(await outlined(page)).toBe(true);
    await page.keyboard.press(line % 2 ? 'Space' : 'Enter');
  }
  await expect(said(page)).toContainText('Casey. That’s what you’re going with?');
  await page.waitForTimeout(A_MOMENT);
  await page.keyboard.press('ArrowRight');
  await expect(replies(page)).toBeVisible();
  await page.waitForTimeout(A_MOMENT);
  expect(await outlined(page)).toBe(true);
  // The keyboard is beside the replies, so Enter alone picks nothing.
  await page.keyboard.press('Enter');
  await expect(replies(page)).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await outlined(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(said(page)).toContainText('Good answer.');
});

/** Whether something has the keyboard and shows it. */
const outlined = (page: Page) =>
  page.evaluate(() => {
    const at = document.activeElement;
    if (!at || at === document.body) return false;
    const { outlineStyle, outlineWidth, outlineColor, boxShadow } = getComputedStyle(at);
    const outline =
      outlineStyle !== 'none' && parseFloat(outlineWidth) >= 2 && !/, 0\)$/.test(outlineColor);
    // The replies have a line down their side instead, until one of them has the keyboard.
    return outline || boxShadow.startsWith('rgb(255, 255, 255)');
  });

test('a screen reader gets every line, who says it, and what the picture shows', async ({
  page,
}) => {
  await open(page, 'scene=last-night&at=2.1&name=Casey');
  await expect(page.getByRole('main')).toMatchAriaSnapshot(`
    - heading "The last night in Hot Springs" [level=1]
    - paragraph: Inside the club in Hot Springs. Dub Hensley leans in close.
    - paragraph: "Dub Hensley: Evening, Casey. Everybody treating you right?"
    - button "Next"
    - button "Leave"
    - button "Skip scene"
  `);
  await expect(page.locator('[aria-live=polite]', { has: said(page) })).toHaveCount(1);
  await page.goto('?scene=last-night&at=7.3');
  await expect(said(page)).toHaveText(/^The radio: Las Vegas hotels/);
  await page.goto('?scene=last-night&at=5.1');
  await expect(said(page)).toHaveText('Narrator: One.');
  // When somebody moves, so does the description.
  await page.goto('?scene=last-night&at=3.1');
  await expect(page.getByText('Dub Hensley stands with his thumbs')).toBeAttached();
  await page.waitForTimeout(A_MOMENT);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText('Dub Hensley points at the door.')).toBeAttached();
});

/** The widest and the tallest names there are. */
const NAMES = {
  'twenty wide letters': 'W'.repeat(20),
  'twenty families': '👨‍👩‍👧‍👦'.repeat(20),
  'twenty dashes, each as wide as three letters': '⸻'.repeat(20),
  'twenty of the widest letter there is': '𒐫'.repeat(20),
  'twenty letters under a pile of marks': `Z${'\u0353\u0301\u0302\u0308'}`.repeat(20),
  'twenty letters of a language that runs the other way': 'عبدالرحمنالقحطانيمحم',
  'one long word in small letters': 'maximilianalexanderr',
};

test('any name fits in every line it’s in, and nothing else is pushed off the screen', async ({
  page,
}, info) => {
  test.slow();
  const small = isPhone(info) ? { width: 667, height: 375 } : { width: 1024, height: 700 };
  const spills: string[] = [];
  for (const [kind, name] of Object.entries(NAMES)) {
    for (const [scene, at] of [
      ['opening', '2.3'],
      ['opening', '4.1'],
      ['opening', '2.4'],
      ['reno-meeting', '4.2'],
      // "Carry on, …", for somebody who has been here before.
      ['title', ''],
    ]) {
      const query = new URLSearchParams({ scene: scene!, at: at!, name, motion: 'reduced' });
      await page.goto(`?${query.toString()}`);
      await expect(page.getByText('Casey')).toHaveCount(0);
      await expect(page.locator('.player-name, .scene-line').first()).toBeVisible();
      for (const size of [info.project.use.viewport!, small]) {
        await page.setViewportSize(size);
        await settled(page);
        const spill = await page.evaluate(() => {
          const wrong: string[] = [];
          const line =
            document.querySelector('.scene-line') ??
            document.querySelector('.player-name')!.closest('button')!;
          const shown = document.createRange();
          shown.selectNodeContents(line);
          // Who says it is only there for screen readers.
          const unseen = line.querySelector('.unseen');
          if (unseen) shown.setStartAfter(unseen);
          const box = line.getBoundingClientRect();
          for (const part of shown.getClientRects()) {
            if (part.right > box.right + 1 || part.left < box.left - 1) wrong.push('sideways');
            if (part.bottom > box.bottom + 6 || part.top < box.top - 6) wrong.push('up or down');
          }
          if (parseFloat(getComputedStyle(line).fontSize) < 11) wrong.push('too small to read');
          for (const button of document.querySelectorAll('button')) {
            const { left, right, top, bottom } = button.getBoundingClientRect();
            if (left < 0 || top < 0 || right > innerWidth || bottom > innerHeight) {
              wrong.push(`${button.textContent} is off the screen`);
            }
          }
          return [...new Set(wrong)];
        });
        if (spill.length > 0)
          spills.push(`${kind}, ${scene} ${at}, ${size.width}: ${spill.join(', ')}`);
      }
    }
  }
  await page.goto(
    `?${new URLSearchParams({ scene: 'opening', at: '4.1', name: NAMES['twenty families'] }).toString()}`,
  );
  await settled(page);
  await screenshot(page, info, 'widest-name');
  expect(spills).toEqual([]);
});

test('a name is typed once, refused kindly when it’s empty, and shown as plain text', async ({
  page,
}, info) => {
  const problems = await open(page, 'scene=title');
  await page.getByRole('button', { name: 'Pull up a chair' }).click();
  const box = page.getByRole('textbox', { name: 'What do they call you?' });
  await expect(box).toBeFocused();
  await page.getByRole('button', { name: 'That’s me' }).click();
  await expect(page.getByRole('status')).toContainText('Everybody’s called something');
  await box.fill('\u200b \u3000');
  await box.press('Enter');
  await expect(page.getByRole('status')).toContainText('nothing there to read');
  await box.fill('a'.repeat(21));
  await box.press('Enter');
  await expect(page.getByRole('status')).toContainText('21 letters');
  await screenshot(page, info, 'name-refused');

  // Written to look like code, like a blank to fill in, and like text that runs backward.
  await box.fill('<i>{name}</i>\u202e$&');
  await box.press('Enter');
  await expect(said(page)).toContainText('Hot Springs');
  await page.goto(`${page.url().replace(/&at=[\d.]+/, '')}&at=2.3`);
  await expect(said(page)).toContainText('<i>{name}</i>$&. That’s what you’re going with?');
  await expect(said(page).locator('i')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('the title opens without waiting for the table, or fetching any of it', async ({
  page,
}, info) => {
  /** Whether any script the page has fetched has PixiJS in it. */
  const hasPixi = async () => {
    const scripts = await page.evaluate(() =>
      performance
        .getEntriesByType('resource')
        .map(({ name }) => name)
        .filter((name) => name.endsWith('.js')),
    );
    expect(scripts.length).toBeGreaterThan(0);
    const texts = scripts.map(async (script) => (await page.request.get(script)).text());
    return (await Promise.all(texts)).some((text) => /pixi\.js|pixijs/i.test(text));
  };

  await page.goto('?scene=title', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'The Long Count' })).toBeVisible();
  const faces = await page.evaluate(() =>
    [...document.fonts].filter(({ status }) => status === 'loaded').map(({ family }) => family),
  );
  expect(new Set(faces.map((face) => face.replaceAll('"', '')))).toEqual(
    new Set(['Besley', 'Barlow Condensed']),
  );
  await screenshot(page, info, 'title');
  expect(await hasPixi()).toBe(false);
  // The plain address is how everybody gets there.
  await page.goto('', { waitUntil: 'networkidle' });
  await expect(page.getByRole('heading', { name: 'The Long Count' })).toBeVisible();
  expect(await hasPixi()).toBe(false);

  // The same question about the table's own page, to know that the answer means something.
  await page.goto('?hands=10 6&dealer=6 10&still', { waitUntil: 'networkidle' });
  await expect(page.locator('canvas')).toBeVisible();
  expect(await hasPixi()).toBe(true);
});

test('with reduce motion on, or asked for by the computer, nothing moves', async ({ page }) => {
  /** Everything on the page that's moving, or that would if it were given time. */
  const moving = () =>
    page.evaluate(() =>
      document.getAnimations().flatMap((animation) => {
        const frames = (animation.effect as KeyframeEffect).getKeyframes();
        const moves = frames.some((frame) => 'transform' in frame || 'translate' in frame);
        const { iterations } = animation.effect!.getTiming();
        return moves || iterations === Infinity ? [(animation as CSSAnimation).animationName] : [];
      }),
    );
  for (const screen of ['title', 'name', 'opening', 'last-night&at=4.1', 'reno-meeting']) {
    await page.goto(`?scene=${screen}&motion=full`);
    await expect(page.getByRole('main')).toBeVisible();
    expect((await moving()).length, `${screen}, moving`).toBeGreaterThan(0);

    await page.goto(`?scene=${screen}&motion=reduced`);
    await expect(page.getByRole('main')).toBeVisible();
    expect(await moving(), `${screen}, with the setting`).toEqual([]);

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(`?scene=${screen}`);
    await expect(page.getByRole('main')).toBeVisible();
    expect(await moving(), `${screen}, with the computer’s setting`).toEqual([]);
    await page.emulateMedia({ reducedMotion: null });
  }
});

test('buttons are big enough for a thumb, on the screen, and apart', async ({ page }, info) => {
  const sizes = isPhone(info)
    ? [info.project.use.viewport!, { width: 667, height: 375 }]
    : [info.project.use.viewport!];
  for (const size of sizes) {
    await page.setViewportSize(size);
    for (const screen of ['title', 'name', 'opening', 'opening&at=2.4', 'last-night&at=2.3']) {
      await page.goto(`?scene=${screen}&motion=reduced`);
      await expect(page.getByRole('button').first()).toBeVisible();
      const all = await buttons(page);
      for (const { text, left, top, right, bottom } of all) {
        const where = `${text} on ${screen} at ${size.width}`;
        expect(Math.min(right - left, bottom - top), where).toBeGreaterThanOrEqual(44);
        expect(left >= 0 && top >= 0 && right <= size.width && bottom <= size.height, where).toBe(
          true,
        );
      }
      const touching = all.flatMap((one, index) =>
        all
          .slice(index + 1)
          .filter(
            (other) =>
              one.left < other.right &&
              other.left < one.right &&
              one.top < other.bottom &&
              other.top < one.bottom,
          )
          .map((other) => `${one.text} and ${other.text}`),
      );
      expect(touching, `${screen} at ${size.width}`).toEqual([]);
    }
  }
});

test('nothing ever covers a face', async ({ page }, info) => {
  test.slow();
  const covered: string[] = [];
  const sizes = isPhone(info)
    ? [info.project.use.viewport!, { width: 667, height: 375 }]
    : [info.project.use.viewport!, { width: 1024, height: 700 }];
  await page.goto('?scene=list');
  const links = page.locator('a[href^="?scene="]');
  // Reading them doesn't wait for the story to load, and then there'd be nothing to look at.
  await expect(links.first()).toBeVisible();
  const scenes = await links.evaluateAll((all) =>
    all.map((link) => link.getAttribute('href')!.slice('?scene='.length)),
  );
  for (const scene of scenes.filter(
    (id) => !['title', 'name', 'outlines', 'people', 'places'].includes(id),
  )) {
    for (let panel = 1; panel <= 12; panel++) {
      await page.goto(`?scene=${scene}&at=${panel}.1&motion=reduced`);
      await expect(said(page)).toBeVisible();
      if (
        panel > 1 &&
        (await page.evaluate(() => new URLSearchParams(location.search).get('at'))) === '1.1'
      )
        break;
      for (const size of sizes) {
        await page.setViewportSize(size);
        const hidden = await page.evaluate(() => {
          // The words, with everything below them, and the buttons at the top.
          const words = document.querySelector('.scene-line')!.getBoundingClientRect();
          const covers = [
            { left: 0, right: innerWidth, top: words.top, bottom: innerHeight },
            ...[...document.querySelectorAll('.scene-ways-out button')].map((button) =>
              button.getBoundingClientRect(),
            ),
          ];
          return [...document.querySelectorAll('[data-face]')]
            .filter((face) => {
              const { left, right, top, bottom } = face.getBoundingClientRect();
              return (
                top < 0 ||
                left < 0 ||
                right > innerWidth ||
                covers.some(
                  (over) =>
                    over.left < right &&
                    left < over.right &&
                    over.top < bottom &&
                    top < over.bottom,
                )
              );
            })
            .map((face) => face.getAttribute('data-face'));
        });
        for (const who of hidden)
          covered.push(`${who} in ${scene}, picture ${panel}, at ${size.width}`);
      }
    }
  }
  expect(scenes).toContain('opening');
  expect(covered).toEqual([]);
});

test('a phone held upright is asked to turn', async ({ page }, info) => {
  await open(page, 'scene=opening');
  const ask = page.getByText('Turn your phone sideways');
  await expect(ask).toBeHidden();
  const tall = isPhone(info) ? { width: 390, height: 844 } : { width: 900, height: 1200 };
  await page.setViewportSize(tall);
  await expect(ask).toBeVisible({ visible: isPhone(info) });
  await expect(said(page)).toBeVisible({ visible: !isPhone(info) });
  if (!isPhone(info)) return;
  // What's under it waits, however often it's tapped.
  for (let tap = 0; tap < 3; tap++) {
    await page.waitForTimeout(A_MOMENT);
    await page.touchscreen.tap(195, 420);
  }
  await page.setViewportSize(info.project.use.viewport!);
  await expect(said(page)).toContainText('The first week of March');
});

test('everybody, everywhere and every scene can be opened from the list', async ({
  page,
}, info) => {
  const problems = await open(page, 'scene=list');
  const links = await page
    .getByRole('link')
    .evaluateAll((all) => all.map((link) => link.getAttribute('href')!));
  expect(links.length).toBeGreaterThan(6);
  for (const link of links) {
    await page.goto(link);
    await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
    await expect(page.locator('svg').first()).toBeAttached();
  }
  await page.goto('?scene=outlines');
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await page.screenshot({
    path: `reports/screenshots/outlines-${info.project.name}.png`,
    fullPage: true,
  });
  expect(problems).toEqual([]);
});
