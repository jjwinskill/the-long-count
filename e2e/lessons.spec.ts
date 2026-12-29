import { expect, test, type Page } from '@playwright/test';
import { readdirSync } from 'node:fs';
import type { Rank } from '../src/engine/card.ts';
import { hiLoValue } from '../src/counting/hi-lo.ts';
import { bestPlay } from '../src/counting/strategy.ts';
import { HANDS, type Answer } from '../src/ui/lessons/skip-test.ts';
import type { LessonScript, StepScript } from '../src/ui/lessons/script.ts';
import type { Game } from '../src/ui/levels/playthrough.ts';
import { Player } from '../src/ui/levels/testing/robot.ts';
import { button, cards, hurry, isPhone, press, watchForProblems } from './at-a-table.ts';
import { screenshot } from './screenshot.ts';

// What happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const PHONES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
];
const DESKTOPS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
];

/** Every lesson there is, in no order that matters. */
const LESSONS = new Map<string, LessonScript>();
for (const file of readdirSync('src/ui/lessons/scripts').sort()) {
  const { default: script } = (await import(`../src/ui/lessons/scripts/${file}`)) as {
    default: LessonScript;
  };
  LESSONS.set(file.replace(/\.ts$/, ''), script);
}

const words = (page: Page) => page.locator('.lesson-says');
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const moves = (page: Page) => page.getByRole('group', { name: 'Your move' });
/** The buttons that can be pressed now. */
const ready = (page: Page) => moves(page).locator('button[aria-disabled="false"]');

async function open(page: Page, address: string, faster = 5): Promise<string[]> {
  if (faster > 1) await page.addInitScript(hurry, faster);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

/** A finger on a button, or the key that's written on it. Never the mouse. */
async function give(page: Page, name: string): Promise<void> {
  const one = button(page, name);
  await expect(one).toHaveAttribute('aria-disabled', 'false');
  if (isPhone(page)) {
    // A quick second tap in the same place isn't taken for the button that has come there since.
    await page.waitForTimeout(220);
    await one.tap();
    return;
  }
  const key = await one.getAttribute('aria-keyshortcuts');
  await page.keyboard.press(key === '⏎' ? 'Enter' : key!.replace('−', '-'));
}

/** A press right after a page has turned up doesn't count, on purpose. */
async function sitDownSoon(page: Page): Promise<void> {
  await expect(button(page, 'Sit down')).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, 'Sit down'));
}

const PLAY_NAMES = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' } as const;

/** Goes through one step the way somebody would who gets everything right, up to the next one. */
async function through(page: Page, step: StepScript, isLast = false): Promise<void> {
  await expect(words(page)).toHaveText(step.say);
  switch (step.ask) {
    case 'play':
      await give(
        page,
        step.right === 'no insurance' ? 'No insurance' : PLAY_NAMES[step.right as 'hit'],
      );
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
    case undefined:
  }
  await give(page, isLast ? 'Got it' : 'Next');
}

test('the plain address is the game, and the table to try things at has one of its own', async ({
  page,
}) => {
  // Whatever else is in it: somebody may have an old link.
  for (const address of ['', '?story', '?town=las-vegas&heat=closer', '?from=a-friend']) {
    await page.goto(address);
    await expect(button(page, 'Pull up a chair')).toBeVisible();
    await expect(page.locator('canvas')).toHaveCount(0);
  }
  await page.goto('?table&town=las-vegas&seed=1&others=0');
  await expect(button(page, 'Deal')).toBeVisible();
  await expect(page.locator('.pit-words')).toHaveText(/^Mr\. Pruitt/);
  await page.goto('?table');
  await expect(button(page, 'Deal')).toBeVisible();
});

test('a new player hears their own name, and goes from the scene to the test and the lessons', async ({
  page,
}, info) => {
  const problems = await open(page, '');
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Quillon');
  await press(page, button(page, 'That’s me'));
  const line = page.locator('.scene-line');
  await expect(line).toContainText('Hot Springs, Arkansas.');
  for (let more = 0; more < 12 && !(await line.innerText()).includes('Quillon'); more++) {
    const before = await line.innerText();
    await expect(async () => {
      await page.getByRole('button', { name: /^Next/ }).click({ timeout: 1_000 });
      await expect(line).not.toHaveText(before, { timeout: 300 });
    }).toPass();
  }
  await expect(line).toContainText('Quillon. That’s what you’re going with?');
  await screenshot(page, info, 'opening-with-a-name');
  await press(page, button(page, /^Skip/));

  await expect(words(page)).toContainText('Know the chart?');
  await screenshot(page, info, 'skip-test-offer');
  await give(page, 'Teach me');
  await expect(title(page)).toHaveText('Hit or stand');
  await expect(button(page, 'Skip this lesson')).toHaveCount(0);
  const [first, second] = LESSONS.get('hit-or-stand')!.steps as [StepScript, StepScript];
  // At the level's own table, which is for matchsticks. For money it would say $2.
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/; bet 2$/);
  await through(page, first);
  await expect(words(page)).toHaveText(second.say);

  // Closing the page in the middle of it comes back to the same place, with the same cards.
  const there = await cards(page).allInnerTexts();
  await page.reload();
  await press(page, button(page, 'Carry on, Quillon'));
  await expect(words(page)).toHaveText(second.say);
  expect(await cards(page).allInnerTexts()).toEqual(there);
  expect(problems).toEqual([]);
});

/** Takes the test with these answers, as far as they go. */
async function answerAll(page: Page, answers: readonly Answer[]): Promise<void> {
  await give(page, 'Test me');
  for (const [at, answer] of answers.entries()) {
    await expect(words(page)).toHaveText(HANDS[at]!.say);
    await expect(page.locator('.lesson-at')).toHaveText(`${at + 1} of 12`);
    await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/; bet 2$/);
    const names = { ...PLAY_NAMES, insure: 'Insure', 'no insurance': 'No insurance' };
    await give(page, names[answer]);
  }
}

test('passing the test goes to level 2, and failing it says what to work on', async ({
  page,
}, info) => {
  test.slow();
  const problems = await open(page, '?story=1&motion=reduced');
  await press(page, button(page, /^Skip/));
  // Everything right but the doubles, which is what a lot of people get wrong.
  await answerAll(
    page,
    HANDS.map(({ right }) => (right === 'double' ? 'hit' : right)),
  );
  await expect(words(page)).toHaveText('9 out of 12. We’ll work on doubling and aces.');
  await expect(page.locator('.lesson-score li')).toHaveText([
    'Hit or stand 6 of 6',
    'Doubling 0 of 2',
    'Aces 0 of 1',
    'Splitting 2 of 2',
    'Insurance 1 of 1',
  ]);
  await screenshot(page, info, 'skip-test-failed');
  const signs = await page
    .locator('.lesson-score li')
    .evaluateAll((all) =>
      all.map((one) => /[✓✕]/.exec(getComputedStyle(one, '::before').content)?.[0]),
    );
  expect(signs).toEqual(['✓', '✕', '✕', '✓', '✓']);
  // It fits on every phone, with all of its lines.
  for (const size of isPhone(page) ? [...PHONES].reverse() : DESKTOPS.toReversed()) {
    await page.setViewportSize(size);
    const isCutOff = () =>
      page.locator('.lesson-words').evaluate((panel) => {
        const { bottom } = panel.getBoundingClientRect();
        return panel.scrollHeight > panel.clientHeight + 1 || bottom > innerHeight;
      });
    await expect.poll(isCutOff, { timeout: 5_000 }).toBe(false);
  }
  await give(page, 'Show me');
  // Only the two lessons that it takes, and then the table.
  for (const name of ['doubling', 'aces']) {
    const { title: called, steps } = LESSONS.get(name)!;
    await expect(title(page)).toHaveText(called);
    for (const [at, step] of steps.entries()) await through(page, step, at === steps.length - 1);
  }
  await expect(page.locator('.screen-title')).toContainText('Level 1');

  await page.evaluate(() => localStorage.clear());
  await page.goto('?story=1&motion=reduced');
  await press(page, button(page, /^Skip/));
  await answerAll(
    page,
    HANDS.slice(0, 11).map(({ right }) => right),
  );
  // It's as far along after closing the page as it was before.
  await page.reload();
  await expect(words(page)).toHaveText('Last one.');
  await give(page, 'Double');
  await expect(words(page)).toHaveText('12 out of 12. You’ve done this before.');
  await screenshot(page, info, 'skip-test-passed');
  await give(page, 'On to level 2');
  await expect(page.locator('.scene-line')).toContainText('You’ve stopped hurting yourself.');
  await press(page, button(page, /^Skip/));
  await expect(title(page)).toHaveText(LESSONS.get('low-cards')!.title);
  expect(problems).toEqual([]);
});

test('every lesson can be done to its end by thumb, or with the keyboard alone', async ({
  page,
}, info) => {
  test.slow();
  const problems = await open(page, '?lesson');
  await expect(page.getByRole('listitem')).toHaveCount(LESSONS.size + 1);
  for (const [name, { title: called, steps }] of LESSONS) {
    await page.goto(`?lesson=${name}`);
    await expect(title(page)).toHaveText(called);
    for (const [at, step] of steps.entries()) {
      await expect(page.locator('.lesson-parts [aria-current]')).toHaveText(
        { why: 'Why', show: 'How', try: 'Try it' }[step.part],
      );
      if (at === 0) {
        await expect(ready(page).first()).toBeVisible();
        await screenshot(page, info, `lesson-${name}`);
      }
      await through(page, step, at === steps.length - 1);
    }
    // By itself, a lesson starts over when it's done.
    await expect(words(page)).toHaveText(steps[0]!.say);
  }
  expect(problems).toEqual([]);
});

test('there’s something to answer within 10 seconds of a lesson opening', async ({ page }) => {
  test.slow();
  for (const [name, { steps }] of LESSONS) {
    // At its real speed.
    await open(page, `?lesson=${name}`, 1);
    await expect(words(page)).toHaveText(steps[0]!.say);
    const opened = Date.now();
    await expect(ready(page).first()).toBeVisible();
    const cardsTook = Date.now() - opened;
    // A slow reader, at 200 words a minute.
    const reading = steps[0]!.say.split(' ').length * 300;
    expect([name, Math.max(cardsTook, reading) < 10_000]).toEqual([name, true]);
    expect(await ready(page).count()).toBeGreaterThan(1);
  }
});

test('in every step of every lesson the words fit, and nothing is on top of the cards', async ({
  page,
}) => {
  test.slow();
  const phone = isPhone(page);
  for (const [name, { steps }] of LESSONS) {
    for (const at of steps.keys()) {
      await page.goto(`?lesson=${name}&at=${at + 1}&motion=reduced`);
      await page.addStyleTag({ content: '.lesson-words * { letter-spacing: 0.02em !important }' });
      await expect(words(page)).toHaveText(steps[at]!.say);
      // The longest thing that's ever said in this step.
      const said = JSON.stringify(steps[at]).match(
        /"(?:say|then|wrong|plus|zero|minus)":"(.*?)"/g,
      )!;
      const longest = said
        .map((one) => one.replace(/^".*?":"|"$/g, ''))
        .sort((a, b) => b.length - a.length)[0]!;
      await words(page)
        .locator('p')
        .evaluate((place, text) => (place.textContent = text), longest);
      for (const size of phone ? PHONES : DESKTOPS) {
        await page.setViewportSize(size);
        const [w, h] = phone ? [844, 390] : [1440, 900];
        const scale = Math.min(size.width / w, size.height / h);
        // The player's cards are in the middle, and the tray is over the words.
        const free = {
          right: (size.width - w * scale) / 2 + (phone ? 328 : 550) * scale,
          top: (phone ? 106 : 214) * scale,
        };
        const problems = () =>
          page.evaluate((free) => {
            const box = (one: Element) => one.getBoundingClientRect();
            const found: string[] = [];
            const panel = document.querySelector('.lesson-words')!;
            const place = box(panel);
            const cutOff = panel.scrollHeight > panel.clientHeight + 1;
            if (cutOff) found.push('the words are cut off');
            if (place.bottom > innerHeight || place.left < 0) {
              found.push('the words are outside the window');
            }
            if (place.right > free.right || place.top < free.top) {
              found.push('the words are on top of something');
            }
            for (const key of document.querySelectorAll('.around button')) {
              const { left, top, right, bottom, width, height } = box(key);
              const called = key.getAttribute('aria-label') ?? key.firstChild?.textContent;
              if (width < 44 || height < 44) found.push(`${called} is ${width} by ${height}`);
              if (right > innerWidth + 1 || bottom > innerHeight + 1) {
                found.push(`${called} is outside the window`);
              }
              const isUnder =
                left < place.right &&
                right > place.left &&
                top < place.bottom &&
                bottom > place.top;
              if (isUnder) found.push(`${called} is under the words`);
              if (key.scrollWidth > key.clientWidth + 1) {
                found.push(`${called} is too long for its button`);
              }
            }
            return found;
          }, free);
        const where = `${name}, step ${at + 1}, ${size.width} wide`;
        // The table takes a moment to fit another window.
        await expect.poll(problems, { message: where, timeout: 5_000 }).toEqual([]);
      }
    }
  }
});

test('every button says what it does, or why it can’t be pressed, and nothing before the cards are there', async ({
  page,
}) => {
  const phone = isPhone(page);
  // At its real speed, to see it before the cards have landed.
  await open(page, '?lesson=hit-or-stand&again', 1);
  await expect(page.locator('.game')).toHaveAttribute('data-pace', 'full');
  for (const name of ['Hit', 'Stand', 'Double', 'Split']) {
    await expect(button(page, name)).toHaveAttribute('aria-disabled', 'true');
  }
  // The drawing itself, and not only which part of it can be seen.
  const waiting = await page.locator('.teacher svg').innerHTML();
  // Somebody who can't wait taps the table, and everything's there.
  const { x, y } = isPhone(page) ? { x: 560, y: 180 } : { x: 960, y: 420 };
  await page.locator('canvas').first().click({ position: { x, y } });
  await expect(ready(page)).toHaveCount(3, { timeout: 1_500 });
  await expect(page.locator('.teacher')).toHaveAttribute('data-who', 'earl');
  // He leans back with his coffee, and sits up once it's the player's turn.
  expect(await page.locator('.teacher svg').innerHTML()).not.toBe(waiting);
  // And he's in the middle of his picture, looking at the table.
  const isThere = await page.locator('.teacher svg').evaluate((svg) => {
    const picture = svg.getBoundingClientRect();
    const drawn = svg.querySelector('g')!.getBoundingClientRect();
    const middle = picture.left + picture.width / 2;
    return drawn.left < middle && drawn.right > middle;
  });
  expect(isThere).toBe(true);

  // The bet is two matchsticks, and nobody says dollars.
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/; bet 2$/);
  await expect(page.getByRole('status')).toHaveText(
    'You’ve got 16, and I’ve got a 6. What do you do?',
  );
  for (const [name, says] of [
    ['Hit', 'Take one more card.'],
    ['Stand', 'Take no more cards.'],
    ['Double', 'Double your bet for exactly one more card.'],
    ['Split', 'Only a pair can be split.'],
    ['Skip this lesson', 'You’ve seen it before.'],
    ['Mute the sound', phone ? 'Mute the sound.' : 'Mute the sound (Q).'],
  ] as const) {
    await expect(button(page, name)).toHaveAccessibleDescription(says);
  }
  // In the same places as at any table.
  const at = async (name: string) => (await button(page, name).boundingBox())!;
  const [hit, stand, double, split] = [
    await at('Hit'),
    await at('Stand'),
    await at('Double'),
    await at('Split'),
  ];
  if (phone) {
    expect([stand.x < hit.x, split.y < double.y, double.y < hit.y]).toEqual([true, true, true]);
    // Holding one down explains it, and doesn't play it.
    await button(page, 'Double').dispatchEvent('pointerdown', { pointerType: 'touch' });
    await expect(page.locator('.lesson-note')).toHaveText(
      'Double your bet for exactly one more card.',
    );
    await button(page, 'Double').dispatchEvent('pointerup', { pointerType: 'touch' });
    await expect(page.locator('.lesson-note')).toHaveCount(0);
  } else {
    expect([hit.x < stand.x, stand.x < double.x, double.x < split.x]).toEqual([true, true, true]);
    await expect(button(page, 'Skip this lesson').locator('kbd')).toHaveText('Esc');
    await button(page, 'Double').hover();
    await expect(page.locator('.bar .note')).toHaveText(
      'Double your bet for exactly one more card.',
    );
  }
  await give(page, 'Hit');
  await expect(button(page, 'Hit')).toHaveAccessibleDescription('You tried that one.');
  if (phone) {
    // Earl has just said why not, so a second try has nothing to add to it.
    await button(page, 'Hit').dispatchEvent('click');
    await expect(words(page)).toHaveAttribute('data-sign', 'wrong');
    await page.waitForTimeout(150);
    await expect(page.locator('.lesson-note')).toHaveCount(0);
  }
  await give(page, 'Stand');
  // The way on is there at once, but not before the hand is over.
  await expect(button(page, 'Next')).toHaveAttribute('aria-disabled', 'true');
  await expect(button(page, 'Next')).toHaveAttribute('aria-disabled', 'false');
  await expect(button(page, 'Next')).toHaveAccessibleDescription('On to what’s next.');
});

test('the keyboard ends up on the way on, but never on a play that could be made by mistake', async ({
  page,
}) => {
  await open(page, '?lesson=hit-or-stand');
  await expect(ready(page)).toHaveCount(3);
  // Somebody who goes from button to button, and doesn't know the letters.
  await button(page, 'Stand').focus();
  await page.keyboard.press('Enter');
  const { steps } = LESSONS.get('hit-or-stand')!;
  for (const step of steps.slice(1, 3)) {
    await expect(button(page, 'Next')).toBeFocused();
    await expect(button(page, 'Next')).toHaveAttribute('aria-disabled', 'false');
    await page.keyboard.press('Enter');
    await expect(words(page)).toHaveText(step.say);
  }
  // Cards to play again. Enter once too often doesn't play them.
  await expect(moves(page)).toBeFocused();
  await expect(ready(page)).toHaveCount(3);
  await page.keyboard.press('Enter');
  await expect(words(page)).toHaveText(steps[2]!.say);
});

test('answers that have been tried are off, and each has its own card or number', async ({
  page,
}) => {
  const off = (name: string) => expect(button(page, name)).toHaveAttribute('aria-disabled', 'true');
  await open(page, '?lesson=low-cards');
  await expect(ready(page)).toHaveCount(2);
  // Two cards that can be told apart, each with something on it.
  const pictures = await page
    .locator('.card-picture')
    .evaluateAll((all) => all.map((one) => (one as HTMLCanvasElement).toDataURL()));
  expect(new Set(pictures).size).toBe(2);
  const blank = await page.evaluate(() => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [240, 336];
    return canvas.toDataURL();
  });
  expect(pictures).not.toContain(blank);
  await give(page, 'A king');
  await expect(words(page)).toHaveText('Bust, and you win. Now try the other one.');
  await off('A king');

  await page.goto('?lesson=insurance');
  await give(page, 'Insure');
  await off('Insure');
  await expect(words(page)).toHaveAttribute('data-sign', 'wrong');

  await page.goto('?lesson=card-values');
  await give(page, 'Down 1');
  await off('Down 1');
  const counted = cards(page).filter({ hasText: /\([+−]1\)/ });
  await expect(counted).toHaveCount(0);
  await give(page, 'Up 1');
  await give(page, 'Next');
  await expect(counted).not.toHaveCount(0);

  await page.goto('?lesson=card-values&at=4');
  for (const wrong of ['−1', '0']) {
    await give(page, wrong);
    await off(wrong);
  }
  await expect(ready(page)).toHaveText(/^\+1/);
  // Two ways to type a plus.
  if (!isPhone(page)) {
    await page.keyboard.press('=');
    await expect(cards(page).filter({ hasText: /^Dealer/ })).toHaveCount(1);
  }
});

test('with reduce motion on, no card flies across a lesson’s table', async ({ page }) => {
  // On the way from the deck to the player's cards.
  const middle = isPhone(page) ? { x: 500, y: 128 } : { x: 862, y: 282 };
  const clip = { x: middle.x - 14, y: middle.y - 14, width: 28, height: 28 };
  // Four times as slow, so that a busy computer sees every card on its way too.
  await page.addInitScript(hurry, 1 / 4);
  const looks = async (motion: string) => {
    await page.goto(`?lesson=hit-or-stand&motion=${motion}`);
    await expect(cards(page)).not.toHaveCount(0);
    const seen = new Set<string>();
    while ((await ready(page).count()) === 0) {
      seen.add((await page.screenshot({ clip })).toString('base64'));
    }
    return seen.size;
  };
  expect(await looks('reduced')).toBe(1);
  expect(await looks('full')).toBeGreaterThan(1);
});

test('a wrong answer says why, costs nothing, and the right one is still there', async ({
  page,
}, info) => {
  await open(page, '?lesson=hit-or-stand');
  const step = LESSONS.get('hit-or-stand')!.steps[0] as Extract<StepScript, { ask: 'play' }>;
  await give(page, 'Hit');
  await expect(words(page)).toHaveText(step.wrong);
  await expect(words(page)).toHaveAttribute('data-sign', 'wrong');
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'true');
  // Not only a color.
  const sign = () =>
    words(page)
      .locator('p')
      .evaluate((line) => /[✓✕]/.exec(getComputedStyle(line, '::before').content)?.[0]);
  expect(await sign()).toBe('✕');
  await screenshot(page, info, 'lesson-wrong');
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/: 10 of .*, 6 of .*; 16/);
  await give(page, 'Stand');
  await expect(words(page)).toHaveText(step.then);
  expect(await sign()).toBe('✓');
});

test('another try at a level has its lessons again, to skip, and not its scene or its test', async ({
  page,
}) => {
  const failed = new Player({}, 1, 5);
  Object.assign(failed.story, { triesBefore: 1 });
  failed.through.setPlace(0, null);
  await page.addInitScript(
    ([key, saved]) => {
      if (!localStorage.getItem(key!)) localStorage.setItem(key!, saved!);
    },
    ['the-long-count.trial', failed.memory.getItem('the-long-count.game')!],
  );
  await open(page, '?story=1');
  for (const name of ['hit-or-stand', 'doubling', 'aces', 'splitting', 'insurance']) {
    await expect(title(page)).toHaveText(LESSONS.get(name)!.title);
    if (isPhone(page)) await button(page, 'Skip this lesson').tap();
    else await page.keyboard.press('Escape');
  }
  await expect(page.locator('.screen-title')).toContainText('Level 1, try 2');
});

test('a lesson holds still while the phone is upright, and goes on from there', async ({
  page,
}) => {
  await open(page, '?lesson=card-values&at=4');
  await expect(ready(page)).toHaveCount(3);
  if (!isPhone(page)) await page.setViewportSize({ width: 844, height: 390 });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('Turn your phone sideways')).toBeVisible();
  // Nothing behind the cover can be reached, not even by going from button to button.
  await page.keyboard.press('Tab');
  expect(await page.evaluate(() => document.activeElement?.closest('.game') ?? null)).toBeNull();
  await expect(page.locator('.game')).toHaveAttribute('inert', '');
  // A wrong answer, which would be answered at once.
  await page.keyboard.press('-');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByText('Turn your phone sideways')).toHaveCount(0);
  // Nothing has been answered, and the first card is still the one that's asked about.
  await expect(words(page)).toHaveText(LESSONS.get('card-values')!.steps[3]!.say);
  await expect(cards(page).filter({ hasText: /^Dealer/ })).toHaveCount(0);
  await button(page, '+1').click();
  await expect(cards(page).filter({ hasText: /^Dealer/ })).toHaveCount(1);
});

test('cards on their way to a lesson wait while the phone is upright', async ({ page }) => {
  // At its real speed, to turn the phone while the cards are dealt.
  await page.setViewportSize({ width: 844, height: 390 });
  await open(page, '?lesson=hit-or-stand', 1);
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveCount(1);
  await expect(ready(page)).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByText('Turn your phone sideways')).toBeVisible();
  const far = await cards(page).allTextContents();
  // Longer than it takes to deal them all.
  await page.waitForTimeout(2_500);
  expect(await cards(page).allTextContents()).toEqual(far);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(ready(page)).toHaveCount(3);
  expect(await cards(page).allTextContents()).not.toEqual(far);
});

test('with reduce motion on, and with the sound off, a lesson is the same lesson', async ({
  page,
}) => {
  await open(page, '?lesson=low-cards&motion=reduced');
  await expect(page.locator('.game-still')).toBeVisible();
  await press(page, button(page, 'Mute the sound'));
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  if (!isPhone(page)) {
    await page.keyboard.press('q');
    await expect(button(page, 'Mute the sound')).toBeVisible();
  }
  const { steps } = LESSONS.get('low-cards')!;
  for (const [at, step] of steps.entries()) await through(page, step, at === steps.length - 1);
});

test('holding a key down never goes past something that hasn’t been read', async ({ page }) => {
  test.skip(isPhone(page), 'There’s no keyboard on a phone.');
  await open(page, '?lesson=low-cards&at=2');
  await expect(words(page)).toHaveText(LESSONS.get('low-cards')!.steps[1]!.say);
  await page.keyboard.down('Enter');
  await expect(words(page)).toHaveText(LESSONS.get('low-cards')!.steps[2]!.say);
  // What the browser does while a key is held.
  for (let more = 0; more < 5; more++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(words(page)).toHaveText(LESSONS.get('low-cards')!.steps[2]!.say);
});

test('the kitchen looks like a kitchen, and a casino like a casino', async ({ page }) => {
  /** What color it is there, on average, from the picture on the screen. */
  const colorAt = async ([x, y]: readonly [number, number], size = 8) => {
    const clip = { x: x - size / 2, y: y - size / 2, width: size, height: size };
    const picture = (await page.screenshot({ clip })).toString('base64');
    return page.evaluate(async (picture) => {
      const image = new Image();
      image.src = `data:image/png;base64,${picture}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [image.width, image.height];
      const pen = canvas.getContext('2d')!;
      pen.drawImage(image, 0, 0);
      const { data } = pen.getImageData(0, 0, image.width, image.height);
      const sum = [0, 0, 0];
      data.forEach((value, at) => at % 4 < 3 && (sum[at % 4]! += value));
      return sum.map((all) => (4 * all) / data.length) as [number, number, number];
    }, picture);
  };
  const [w, h] = isPhone(page) ? [844, 390] : [1440, 900];
  // Beside the player's cards, on the cloth, and where the wooden rail is in a casino.
  const cloth = [0.62 * w, 0.45 * h] as const;
  const bet = isPhone(page) ? ([422, 326] as const) : ([720, 657] as const);

  await open(page, '?story=1&straight&seed=1&motion=reduced&pace=full');
  await sitDownSoon(page);
  await press(page, button(page, 'Add 5 matchsticks'));
  await page.waitForTimeout(800);
  const [red, green] = await colorAt(cloth);
  expect(red).toBeGreaterThan(1.8 * green);
  const all = isPhone(page) ? 24 : 40;
  const matches = await colorAt(bet, all);
  await page.goto('?story=3&straight&seed=1&motion=reduced&pace=full');
  await sitDownSoon(page);
  await press(page, button(page, 'Add $5'));
  await page.waitForTimeout(800);
  const [feltRed, feltGreen] = await colorAt(cloth);
  expect(feltGreen).toBeGreaterThan(1.8 * feltRed);
  // A red chip in the one, and pale wood in the other.
  const [chipRed, chipGreen] = await colorAt(bet, all);
  expect(chipRed - chipGreen).toBeGreaterThan(matches[0] - matches[1] + 20);
});

test('the table is fetched while the first scene plays, and not before', async ({ page }) => {
  const fetched: string[] = [];
  page.on('response', (response) => fetched.push(response.url()));
  await page.goto('');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await page.waitForLoadState('networkidle');
  const table = () => fetched.filter((address) => /LessonPage.*\.js/.test(address)).length;
  expect(table()).toBe(0);
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Quillon');
  await press(page, button(page, 'That’s me'));
  await expect(page.locator('.scene-line')).toContainText('Hot Springs, Arkansas.');
  // Nobody has pressed anything yet, so there's time.
  await expect.poll(table).toBeGreaterThan(0);
});

test('a lesson that can’t be fetched says so, and is there again once it can be', async ({
  page,
  context,
}) => {
  let gone = true;
  await context.route(/LessonPage/, (route) => (gone ? route.abort() : route.continue()));
  await page.goto('?story=2&motion=reduced');
  await press(page, button(page, /^Skip/));
  await expect(title(page)).toHaveText('The table didn’t load');
  gone = false;
  await page.waitForTimeout(500);
  await press(page, button(page, 'Try again'));
  await expect(title(page)).toHaveText(LESSONS.get('low-cards')!.title);
});

/** Plays on from here, hand after hand, the way this player does, up to the report card. */
async function playOut(page: Page, how: { play: 'the chart' | 'Hit'; counts: 'right' | 'wrong' }) {
  const over = button(page, 'See how you did');
  for (let moves = 0; moves < 1_000; moves++) {
    // All in one look, because anything can have gone by the time of the next one.
    const { step, saved } = await page.evaluate(() => {
      const has = (what: string) => document.querySelector(what) !== null;
      const step = () => {
        if (has('.leaving')) return 'over';
        if (has('.verdict p')) return 'verdict';
        if (has('.check')) return 'check';
        if (has('.key-hit[aria-disabled="false"]')) return 'play';
        if (has('.key-decline')) return 'insurance';
        if (has('.key-deal[aria-disabled="false"]')) return 'bet';
        return has('.key-chip[aria-disabled="false"]') ? 'chips' : 'watch';
      };
      return { step: step(), saved: localStorage.getItem('the-long-count.trial')! };
    });
    const { table, count } = (JSON.parse(saved.split('\n')[1]!) as Game).seat?.sitting ?? {};
    // Without a limit, a click waits for a button that has just gone.
    const click = (name: string | RegExp) =>
      button(page, name)
        .first()
        .click({ timeout: 1_000 })
        .catch(() => {});
    switch (step) {
      case 'over':
        // Pressing it right away doesn't count.
        await page.waitForTimeout(150);
        await over.click();
        return;
      case 'chips':
        await click(/^Add 5 /);
        break;
      case 'bet':
        await click(/^(Deal|Same bet)/);
        break;
      case 'insurance':
        await click('No insurance');
        break;
      case 'play':
        await click(how.play === 'Hit' ? 'Hit' : PLAY_NAMES[bestPlay(table!, null)]);
        break;
      case 'check':
        await answerCheck(page, how.counts === 'right' ? count!.running : count!.running + 1);
        break;
      case 'verdict':
        await click(/^(Next hand|Show them all)$/);
        break;
      default:
        await page.waitForTimeout(40);
    }
  }
  throw new Error('This level has no end.');
}

async function answerCheck(page: Page, count: number): Promise<void> {
  const text = count > 0 ? `+${count}` : count < 0 ? `−${-count}` : '0';
  if (!isPhone(page)) await page.getByRole('textbox').fill(String(count));
  else {
    const strip = page.getByRole('slider');
    await strip.focus();
    for (let steps = 0; steps < Math.abs(count); steps++) {
      await page.keyboard.press(count > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    await expect(strip)
      .toHaveAttribute('aria-valuetext', text)
      .catch(() => {});
  }
  await button(page, /^That’s it/).click();
}

/** What's done with the last hands of a level, when it could still go either way. */
const ENDINGS = [
  { level: 1, passes: true, play: 'the chart', counts: 'right' },
  { level: 1, passes: false, play: 'Hit', counts: 'right' },
  { level: 2, passes: true, play: 'the chart', counts: 'right' },
  { level: 2, passes: false, play: 'the chart', counts: 'wrong' },
] as const;
for (const { level, passes, ...how } of ENDINGS) {
  test(`level ${level} can be ${passes ? 'passed' : 'failed'} at the table, and leads on from there`, async ({
    page,
  }, info) => {
    test.slow();
    const player = new Player({}, level, 5);
    // A robot plays up to here, and then it has been wrong as often as it may be.
    player.playUntil(() => player.story.card.hands >= 34 && player.isAt('bet'));
    const { card } = player.story;
    Object.assign(card.plays, { right: 45, asked: 50 });
    if (level === 2) Object.assign(card.runningCounts, { right: 28, asked: 35 });
    player.through.setPlace(0, null);
    const saved = player.memory.getItem('the-long-count.game')!;
    await page.addInitScript(
      ([key, saved]) => {
        if (!localStorage.getItem(key!)) localStorage.setItem(key!, saved!);
      },
      ['the-long-count.trial', saved],
    );
    await open(page, `?story=${level}&pace=full&motion=reduced`);
    await playOut(page, how);
    await expect(title(page)).toHaveText(passes ? 'You passed' : 'Not this time');
    const grades = page.getByRole('list', { name: 'Your grades' }).getByRole('listitem');
    await expect(grades).toHaveCount(level);
    await expect(page.locator('.outcome')).toContainText(
      passes ? 'On to the next level.' : level === 1 ? 'Your plays were' : 'Your count was',
    );
    await screenshot(page, info, `level-${level}-${passes ? 'passed' : 'failed'}`);
    await page.waitForTimeout(150);
    await press(page, button(page, passes ? 'Go on' : 'Try again'));
    if (!passes) {
      // The lessons again, each with a way past it.
      const first = level === 1 ? 'hit-or-stand' : 'low-cards';
      await expect(title(page)).toHaveText(LESSONS.get(first)!.title);
      await expect(button(page, 'Skip this lesson')).toBeVisible();
    } else if (level === 1) await expect(page.locator('.scene-line')).toBeVisible();
    else await expect(page.locator('.screen-title')).toContainText('Level 3');
  });
}
