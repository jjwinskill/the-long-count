import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { button, hurry, isPhone, press, tab, watchForProblems } from './at-a-table.ts';
import {
  asks,
  bringTheClock,
  countDown,
  give,
  heardAtTheClock,
  settleChance,
  turned,
  turnOn,
  topValue,
  untilItCounts,
  type WithClock,
} from './at-the-clock.ts';
import { answer, GAME, goOn, open, playedTo, saved, storyIn, TRIAL } from './in-a-level.ts';
import { line, moving, readScene } from './in-a-scene.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const BEST = 'the-long-count.best-time';
const PHONES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
];
const DESKTOPS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
];
const windowsFor = (page: Page) => (isPhone(page) ? PHONES : DESKTOPS);
const title = (page: Page) => page.getByRole('heading', { level: 1 });
const oneDeck = (page: Page) => button(page, /^One deck/);
const time = (page: Page) => page.locator('.deck-time');
const result = (page: Page) => page.locator('.deck-result');
const best = (page: Page) => page.evaluate((key) => localStorage.getItem(key), BEST);

/** From the title to a deck that nobody has touched yet. */
async function toTheDeck(page: Page): Promise<void> {
  await press(page, oneDeck(page));
  await expect(title(page)).toHaveText('A deck against the clock');
  await expect(button(page, /^Turn the first card/)).toBeFocused();
}

/** Whatever is on the page to press: all of it is in sight, big enough for a thumb, and apart. */
async function hasRoom(page: Page, where: string): Promise<void> {
  const boxes = await page.getByRole('button').evaluateAll((all) =>
    all.map((one) => {
      const { left, top, right, bottom } = one.getBoundingClientRect();
      return { name: one.textContent, left, top, right, bottom };
    }),
  );
  const { width, height } = page.viewportSize()!;
  for (const [at, one] of boxes.entries()) {
    const what = `${one.name} ${where}, at ${width} by ${height}`;
    expect(Math.min(one.right - one.left, one.bottom - one.top), what).toBeGreaterThanOrEqual(43.9);
    expect(one.left >= 0 && one.top >= 0 && one.right <= width && one.bottom <= height, what).toBe(
      true,
    );
    const on = boxes
      .slice(at + 1)
      .filter((other) => one.left < other.right - 0.5 && other.left < one.right - 0.5)
      .filter((other) => one.top < other.bottom - 0.5 && other.top < one.bottom - 0.5);
    expect(on, what).toEqual([]);
  }
}

test('a deck is counted down from the title, without a game, and its time is there after closing the page', async ({
  page,
}, info) => {
  await settleChance(page, 30);
  const problems = await open(page, '');
  await toTheDeck(page);
  await screenshot(page, info, 'deck-before');
  await expect(page.locator('.deck-before')).toContainText(
    'Players learn to do a deck in 20 seconds.',
  );
  let count = 0;
  for (const [from, to] of [
    [14, 22],
    [30, 38],
  ] as const) {
    count = await turnOn(page, count);
    await expect(asks(page)).toHaveText('Stop there. What’s the count?');
    const stop = await turned(page);
    expect(stop).toBeGreaterThanOrEqual(from);
    expect(stop).toBeLessThanOrEqual(to);
    // No key turns another one now, and the card that was turned last can still be seen.
    await page.waitForTimeout(250);
    if (from === 14) await screenshot(page, info, 'deck-stop');
    await expect(page.locator('.deck-card').last()).toBeInViewport({ ratio: 0.9 });
    await give(page, count);
    await expect(page.locator('.deck-says')).toContainText('Go on.');
    if (from === 14) await screenshot(page, info, 'deck-turning');
  }
  count = await turnOn(page, count);
  await expect(asks(page)).toHaveText('One card left. What’s the count?');
  expect(await turned(page)).toBe(51);
  await give(page, count);

  await expect(time(page)).toHaveText(/^(\d+ minutes? )?\d+\.\d seconds$/);
  await expect(result(page)).toContainText('Every count was right. That’s your time to beat.');
  await expect(result(page)).toContainText('so the deck comes to zero.');
  await screenshot(page, info, 'deck-best');
  const kept = (await best(page)) ?? 'nothing was kept';
  expect(kept).toMatch(/^\{"version":1,"tenths":\d+\}$/);

  // It's there on the title, after closing the page, and after beginning a game.
  await goOn(page, 'To the title');
  await expect(oneDeck(page)).toContainText('Your best:');
  await page.goto('about:blank');
  await page.goto('');
  await expect(oneDeck(page)).toContainText('Your best:');
  await press(page, button(page, /^Pull up a chair/));
  await page.getByRole('textbox').fill('Quillon');
  await page.keyboard.press('Enter');
  await expect(line(page)).toBeVisible();
  expect(await best(page)).toBe(kept);
  await page.goto('');
  // And after starting that one over.
  await press(page, button(page, 'Start over'));
  await goOn(page, 'Start over');
  await page.getByRole('textbox').fill('Marlow');
  await page.keyboard.press('Enter');
  await expect(line(page)).toBeVisible();
  expect(storyIn(await saved(page, GAME)).name).toBe('Marlow');
  expect(await best(page)).toBe(kept);
  expect(problems).toEqual([]);
});

/**
 * One press every tenth of a second, until the question has been there for a whole one. The page's
 * clock is held, because a busy computer would lose the rhythm now and then. Whoever has waited for
 * half a second isn't tapping on any more, so that press would be meant, and has to work.
 */
async function keepOn(page: Page, pressIt: () => Promise<void>): Promise<void> {
  const clock = (does: 'hold' | 'tick' | 'letGo') =>
    page.evaluate((does) => (window as unknown as WithClock).heldClock[does](100), does);
  await clock('hold');
  for (let since = 0; since < 10;) {
    await pressIt();
    if ((await asks(page).count()) > 0) since += 1;
    await clock('tick');
  }
  await clock('letGo');
}

/** Says something at a stop, at the page's real speed, and has a look at the cards if it was wrong. */
async function sayAnything(page: Page): Promise<void> {
  await page.waitForTimeout(1_600);
  await answer(page, 0);
  await expect(button(page, /^(Show them all|Next card.*)$/).first()).toBeVisible();
  if ((await button(page, 'Show them all').count()) > 0) {
    await page.waitForTimeout(500);
    await press(page, button(page, 'Show them all'));
    await page.waitForTimeout(500);
    await press(page, button(page, 'Go on'));
  }
  await expect(button(page, /^Next card/)).toBeFocused();
}

/** Two decks, because which of the thumbs turns the last card before a stop makes a difference. */
for (const deck of [40, 43])
  test(`turning cards as fast as anybody can never answers what’s asked, with one thumb or two, in deck ${deck}`, async ({
    page,
  }) => {
    // At its real speed, because that's what this is about.
    await settleChance(page, deck);
    await bringTheClock(page);
    const problems = await open(page, '', 1);
    await toTheDeck(page);
    await untilItCounts(page, 800);
    await press(page, button(page, /^Turn the first card/));
    const { x, y, width, height } = (await page.locator('.deck-turn').boundingBox())!;
    // One where the button is, which is where the answer will be, and one on the cards.
    const thumbs = [
      [x + width / 2, y + height / 2],
      [x + width / 2, y - 40],
      [100, y],
    ] as const;
    let taps = 0;
    await keepOn(page, async () => {
      const [left, top] = thumbs[taps++ % 3]!;
      if (isPhone(page)) await page.touchscreen.tap(left, top);
      else await page.mouse.click(left, top);
    });
    await expect(asks(page)).toHaveText('Stop there. What’s the count?');
    const first = await turned(page);
    /** Nobody has begun to answer: the box is as it was, and says nothing about what's in it. */
    const isUntouched = async () => {
      if (isPhone(page)) return;
      await expect(page.getByRole('textbox')).toHaveValue('0');
      await expect(page.locator('.deck-check .problem')).toHaveCount(0);
    };
    await isUntouched();
    /** The keyboard is just as quick. */
    const mash = async () => {
      let keys = 0;
      await keepOn(page, () => page.keyboard.press(keys++ % 2 ? 'Space' : 'Enter'));
    };
    await sayAnything(page);
    await mash();
    await expect(asks(page)).toHaveText('Stop there. What’s the count?');
    expect(await turned(page)).toBeGreaterThan(first);
    await isUntouched();
    await sayAnything(page);
    await mash();
    await expect(asks(page)).toHaveText('One card left. What’s the count?');
    expect(await turned(page)).toBe(51);
    await isUntouched();
    await expect(time(page)).toHaveCount(0);
    expect(problems).toEqual([]);
  });

interface Place {
  clientX: number;
  clientY: number;
}
/** A tap on "That's it". All in milliseconds since the question came. */
interface Tap {
  /** When the finger goes down. */
  down: number;
  /** When the page hears of it, if that isn't at once. A slow phone can be stuck for a moment. */
  heard?: number;
}
interface Tapping {
  /** Where the cards are turned. On the button, if nobody says. */
  place?: Place;
  /** For how long the finger that turned the last card stays down. */
  holds?: number;
  /** Whether the question gets drawn before anything else comes. */
  isDrawn?: boolean;
  taps?: Tap[];
}

/**
 * Runs in the page and holds its clock, so that a busy computer can't change how long anything takes.
 * It turns cards in one place with a finger, eight in a second, until the count is asked for, and
 * then taps on "That's it". It says where that is.
 */
async function tapOn({ place, holds = 30, isDrawn = true, taps = [] }: Tapping): Promise<Place> {
  const { heldClock } = window as unknown as WithClock;
  const middle = (of: string) => {
    const { left, top, width, height } = document.querySelector(of)!.getBoundingClientRect();
    return { clientX: left + width / 2, clientY: top + height / 2 };
  };
  const send = (kind: string, { clientX, clientY }: Place, at = performance.now()) => {
    const Kind = kind === 'click' ? MouseEvent : PointerEvent;
    const detail = kind === 'click' ? 1 : 0;
    const event = new Kind(kind, { bubbles: true, cancelable: true, detail, clientX, clientY });
    Object.defineProperty(event, 'timeStamp', { value: at });
    // A finger that's lifted presses whatever is there by then.
    document.elementFromPoint(clientX, clientY)!.dispatchEvent(event);
  };
  const isAsked = () => document.querySelector('.deck-check .key-gold') !== null;
  const drawn = () => new Promise((done) => requestAnimationFrame(() => setTimeout(done)));
  heldClock.hold();
  let on = place ?? middle('.deck-turn');
  for (;;) {
    send('pointerdown', on);
    // The page changes right after a press, and before anything of it is drawn.
    await Promise.resolve();
    if (isAsked()) break;
    heldClock.tick(30);
    send('click', on);
    heldClock.tick(95);
    await drawn();
    on = place ?? middle('.deck-turn');
  }
  const asked = performance.now();
  const upTo = (time: number) => heldClock.tick(asked + time - performance.now());
  const answer = middle('.deck-check .key-gold');
  if (isDrawn) await drawn();
  // A page that's stuck already hears of this one late too.
  upTo(isDrawn ? holds : taps[0]!.heard!);
  send('click', on, asked + holds);
  for (const { down, heard = down } of taps) {
    upTo(heard);
    send('pointerdown', answer, asked + down);
    send('click', answer, asked + down);
    await Promise.resolve();
  }
  heldClock.letGo();
  return answer;
}

/** Whether something has answered since then. */
async function isAnswered(page: Page, question: string): Promise<boolean> {
  // In a window for a mouse nobody can say 0 by pressing: it asks for something to be typed.
  if (!isPhone(page)) return (await page.locator('.deck-check .problem').count()) > 0;
  return page.evaluate((question) => {
    return document.querySelector('.deck-check h2')?.textContent !== question;
  }, question);
}
const STOP = 'Stop there. What’s the count?';
const END = 'One card left. What’s the count?';

/** From the title to right after the first card, at the page's real speed and with its clock. */
async function toTheFirstCard(page: Page, deck: number): Promise<void> {
  await settleChance(page, deck);
  await bringTheClock(page);
  await open(page, '', 1);
  await toTheDeck(page);
  await untilItCounts(page, 800);
  await press(page, button(page, /^Turn the first card/));
}

test('no press from before the question answers it, nor one right after it, and one that’s meant works at once', async ({
  page,
}) => {
  await toTheFirstCard(page, 45);
  // A tenth of a second after it came, nobody has seen it yet, wherever they press.
  const place = await page.evaluate(tapOn, { taps: [{ down: 100 }] });
  expect(await isAnswered(page, STOP)).toBe(false);
  await sayAnything(page);
  // The thumb that turned the last card was down before the question, and stays where the answer is.
  await page.evaluate(tapOn, { place, holds: 1_700 });
  expect(await isAnswered(page, STOP)).toBe(false);
  await sayAnything(page);
  // And whoever has read it doesn't have to press twice.
  await page.evaluate(tapOn, { place, taps: [{ down: 700 }] });
  await expect.poll(() => isAnswered(page, END)).toBe(true);
});

test('a phone that’s stuck when the question comes takes no tap for an answer that wasn’t one', async ({
  page,
}) => {
  await toTheFirstCard(page, 45);
  const cards = { clientX: 100, clientY: page.viewportSize()!.height - 60 };
  // It hasn't even drawn the question. Somebody has waited half a second, but for the next card.
  const place = await page.evaluate(tapOn, {
    place: cards,
    isDrawn: false,
    taps: [{ down: 500, heard: 700 }],
  });
  expect(await isAnswered(page, STOP)).toBe(false);
  await sayAnything(page);
  // It's drawn, and the other thumb comes down before anybody can have seen it.
  await page.evaluate(tapOn, { place: cards, taps: [{ down: 200, heard: 800 }] });
  expect(await isAnswered(page, STOP)).toBe(false);
  await sayAnything(page);
  // Somebody taps on in the same rhythm, and the page hears of all that at once.
  const taps = [120, 240, 360, 480].map((down) => ({ down, heard: 1_000 }));
  await page.evaluate(tapOn, { place, taps });
  expect(await isAnswered(page, END)).toBe(false);
});

test('a tap that’s meant is an answer, however late the page hears of it', async ({ page }) => {
  await toTheFirstCard(page, 45);
  await page.evaluate(tapOn, { taps: [{ down: 900, heard: 1_600 }] });
  await expect.poll(() => isAnswered(page, STOP)).toBe(true);
});

test('a press that was meant for the title doesn’t start the clock, and one that’s for the deck does', async ({
  page,
}) => {
  await settleChance(page, 47);
  await open(page, '', 1);
  await expect(oneDeck(page)).toBeVisible();
  // From the first moment there's a card to turn, which is when somebody presses for the second time.
  await page.evaluate(() => {
    /** `ago` is how long the page took to hear of it. */
    const pressAll = (ago: number) => {
      const on = document.querySelector<HTMLElement>('.deck-turn')!;
      const all = [
        new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
        new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }),
        new MouseEvent('click', { detail: 1, bubbles: true, cancelable: true }),
        // As a screen reader does it.
        new MouseEvent('click', { detail: 0, bubbles: true, cancelable: true }),
      ];
      const at = performance.now() - ago;
      for (const one of all) {
        Object.defineProperty(one, 'timeStamp', { value: at });
        on.dispatchEvent(one);
      }
    };
    const isThere = () => document.querySelector('.deck-turn[aria-disabled="false"]') !== null;
    const watch = new MutationObserver(() => {
      if (!isThere()) return;
      watch.disconnect();
      const since = performance.now();
      pressAll(0);
      // A slow phone is stuck for a second, and hears of it then.
      setTimeout(() => {
        pressAll(performance.now() - since - 300);
        document.body.dataset['pressed'] = 'twice';
      }, 1_000);
    });
    watch.observe(document, { attributes: true, childList: true, subtree: true });
  });
  await press(page, oneDeck(page));
  await expect(page.locator('body')).toHaveAttribute('data-pressed', 'twice');
  expect(await turned(page)).toBe(0);
  await expect(page.locator('.deck-before')).toBeVisible();
  // By now anybody has read what's on the button.
  await page.keyboard.press('Enter');
  await expect.poll(() => turned(page)).toBe(1);
});

/** How far the hand of the watch has gone around, in degrees. It takes a minute for all of them. */
const handAt = (page: Page) =>
  page.locator('.stopwatch-hand').evaluate((hand) => {
    const { a, b } = new DOMMatrix(getComputedStyle(hand).transform);
    return (Math.round((Math.atan2(b, a) * 1_800) / Math.PI) / 10 + 360) % 360;
  });

test('the hand of the watch goes around with the clock, stands still with it, and goes on from there', async ({
  page,
}) => {
  await settleChance(page, 48);
  // At its real speed, or the hand would be slower than the clock.
  await open(page, '', 1);
  await toTheDeck(page);
  await untilItCounts(page, 800);
  await page.keyboard.press('Space');
  await expect.poll(() => turned(page)).toBe(1);
  // Two seconds are 12 degrees.
  await page.waitForTimeout(2_000);
  const running = await handAt(page);
  expect(running).toBeGreaterThan(11);
  const count = await turnOn(page, await topValue(page));
  // Longer than any rhythm that the cards were turned in.
  await page.waitForTimeout(1_000);
  await answer(page, count);
  await expect(page.locator('.deck-says')).toContainText('Go on.');
  // It isn't back at the top, and doesn't move however long somebody takes.
  const stopped = await handAt(page);
  expect(stopped).toBeGreaterThan(running);
  await page.waitForTimeout(700);
  expect(await handAt(page)).toBe(stopped);
  await page.keyboard.press('Space');
  await expect.poll(() => handAt(page)).toBeGreaterThan(stopped + 1);
});

test('a press turns one card, however long it lasts, and a finger anywhere will do', async ({
  page,
}) => {
  await settleChance(page, 50);
  await open(page, '');
  await toTheDeck(page);
  // Nothing but the button begins it: somebody may still be reading.
  await untilItCounts(page);
  await page.mouse.click(60, page.viewportSize()!.height - 60);
  expect(await turned(page)).toBe(0);
  await press(page, button(page, /^Turn the first card/));
  await expect.poll(() => turned(page)).toBe(1);
  await page.keyboard.down('Space');
  for (let repeats = 0; repeats < 5; repeats++) await page.keyboard.down('Space');
  await page.keyboard.up('Space');
  await expect.poll(() => turned(page)).toBe(2);
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => turned(page)).toBe(3);
  await press(page, button(page, /^Next card/));
  await expect.poll(() => turned(page)).toBe(4);
  await page.mouse.click(60, page.viewportSize()!.height - 60);
  await expect.poll(() => turned(page)).toBe(5);
  // A screen reader only sends the click.
  await button(page, /^Next card/).evaluate((one: HTMLButtonElement) => one.click());
  await expect.poll(() => turned(page)).toBe(6);
  // Nothing comes after any of them.
  await page.waitForTimeout(300);
  expect(await turned(page)).toBe(6);
  // And the sound isn't a card.
  await press(page, button(page, 'Mute the sound'));
  await page.waitForTimeout(100);
  expect(await turned(page)).toBe(6);
});

test('a wrong count shows where it slipped, and the deck goes on from the right one, with no best time', async ({
  page,
}, info) => {
  await settleChance(page, 60);
  const problems = await open(page, '?motion=reduced');
  await toTheDeck(page);
  const count = await turnOn(page);
  const stop = await turned(page);
  await give(page, count + 2);
  const signed = (one: number) => (one > 0 ? `+${one}` : one < 0 ? `−${-one}` : '0');
  await expect(asks(page)).toHaveText(`It’s ${signed(count)}, and you said ${signed(count + 2)}.`);
  await goOn(page, 'Show them all');
  // Every card since the beginning, with the count beside each.
  await expect(page.locator('.again li')).toHaveCount(stop + 1);
  await expect(page.locator('.again-last b')).toHaveText(signed(count));
  for (const size of windowsFor(page)) {
    await page.setViewportSize(size);
    await hasRoom(page, 'after a wrong count');
  }
  await page.setViewportSize(windowsFor(page)[0]!);
  await screenshot(page, info, 'deck-slipped');
  await goOn(page, 'Go on');
  await expect(page.locator('.deck-says')).toHaveText(`“Go on from ${signed(count)}.”`);
  const second = await turnOn(page, count);
  await give(page, second);
  await give(page, await turnOn(page, second));
  await expect(result(page)).toContainText('A count was off, so this time isn’t kept.');
  await expect(result(page)).not.toContainText('Your best');
  expect(await best(page)).toBeNull();
  // Another deck is another order of cards.
  const first = await heardAtTheClock(page).innerText();
  expect(first).toContain('seconds.');
  await goOn(page, 'Another deck');
  await expect(button(page, /^Turn the first card/)).toBeFocused();
  expect(await turned(page)).toBe(0);
  expect(problems).toEqual([]);
});

test('a deck that nobody can see is put away while the clock runs, and waits while it doesn’t', async ({
  page,
}) => {
  await settleChance(page, 70);
  await open(page, '');
  await toTheDeck(page);
  /** As when somebody goes to another tab, or a call comes in. */
  const goAway = () =>
    page.evaluate(() => {
      const hidden = (is: boolean) => {
        Object.defineProperty(document, 'hidden', { value: is, configurable: true });
        document.dispatchEvent(new Event('visibilitychange'));
      };
      hidden(true);
      hidden(false);
    });
  await goAway();
  await expect(page.locator('.deck-before')).toContainText('One card at a time');
  await untilItCounts(page);
  await page.keyboard.press('Space');
  await page.keyboard.press('Space');
  await expect.poll(() => turned(page)).toBe(2);
  await goAway();
  await expect(page.locator('.deck-before')).toContainText('You were gone for a moment');
  expect(await turned(page)).toBe(0);
  if (isPhone(page)) {
    // Turning the phone covers the cards, so it's the same.
    await untilItCounts(page);
    await page.keyboard.press('Space');
    await expect.poll(() => turned(page)).toBe(1);
    // A screen reader may read out whatever is there first, so everything is kept.
    await page.evaluate(() => {
      const warned: string[] = [];
      Object.assign(window, { warned });
      new MutationObserver(() => {
        const says = document.querySelector('[role="alert"] p:last-child')?.textContent;
        if (says && says !== warned.at(-1)) warned.push(says);
      }).observe(document, { childList: true, characterData: true, subtree: true });
    });
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('alert')).toBeVisible();
    // That deck is gone at this moment, so nobody may hear that it's waiting for them.
    const warned = () => page.evaluate(() => (window as unknown as { warned: string[] }).warned);
    expect(await warned()).toEqual([
      'The clock was running, so that deck was put away. A fresh one is waiting.',
    ]);
    await page.setViewportSize(PHONES[0]!);
    await expect(page.locator('.deck-before')).toContainText('You were gone for a moment');
  }
  // While the count is asked for, everything stays where it is.
  const count = await turnOn(page);
  const stop = await turned(page);
  await goAway();
  expect(await turned(page)).toBe(stop);
  if (isPhone(page)) {
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('alert')).toContainText(
      'The deck is waiting, and the clock stands still.',
    );
    await page.setViewportSize(PHONES[0]!);
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(await turned(page)).toBe(stop);
  }
  await give(page, count);
  await expect(page.locator('.deck-says')).toContainText('That’s it');
});

test('a best time can’t be undone in a second tab, and is there in both at once', async ({
  page,
  context,
}) => {
  await settleChance(page, 80);
  await open(page, '');
  const other = await context.newPage();
  await settleChance(other, 90);
  await open(other, '');
  await toTheDeck(other);
  // Somebody has been very fast on the first page. The other one hears of it by itself.
  await expect(oneDeck(page)).toContainText('Against the clock');
  await page.evaluate((key) => localStorage.setItem(key, '{"version":1,"tenths":4}'), BEST);
  await expect(other.locator('.deck-before')).toContainText('Your best is 0.4 seconds.');
  await countDown(other);
  await expect(result(other)).toContainText('Every count was right. Your best is 0.4 seconds.');
  expect(await best(page)).toBe('{"version":1,"tenths":4}');
  // A better one in this tab is on the title of the other.
  await page.evaluate((key) => localStorage.removeItem(key), BEST);
  await page.reload();
  await expect(oneDeck(page)).toContainText('Against the clock');
  await goOn(other, 'Another deck');
  await countDown(other);
  await expect(result(other)).toContainText('That’s your time to beat.');
  await expect(oneDeck(page)).toContainText('Your best:');
});

test('a browser that can’t keep anything says so, and the time is there as long as the page is', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('There’s no room.', 'QuotaExceededError');
    };
  });
  await settleChance(page, 100);
  const problems = await open(page, '');
  await toTheDeck(page);
  await countDown(page);
  await expect(result(page)).toContainText('That’s your time to beat.');
  await expect(result(page)).toContainText('This browser doesn’t keep it');
  for (const size of windowsFor(page)) {
    await page.setViewportSize(size);
    await hasRoom(page, 'once it’s over');
    await expect(result(page).locator('p').last()).toBeInViewport({ ratio: 0.9 });
  }
  await goOn(page, 'To the title');
  await expect(oneDeck(page)).toContainText('Your best:');
  // Going to another page and back would lose it, so that opens beside this one.
  await expect(page.getByRole('link', { name: 'About' })).toHaveAttribute('target', '_blank');
  expect(problems).toEqual([]);
});

test('every button on the title is in sight and can be pressed in every window, with a game and without', async ({
  page,
}, info) => {
  const names = (page: Page) =>
    page.locator('.title-choices button').evaluateAll((all) => all.map((one) => one.textContent));
  const look = async (game: string) => {
    for (const size of windowsFor(page)) {
      await page.setViewportSize(size);
      await hasRoom(page, game);
      // A finger on any of them gets that one, and nothing on top of it.
      for (const one of await page.locator('.title-choices button').all()) {
        await one.click({ trial: true });
        // Every word on it is inside it. What runs over the edge isn't part of a button's own size.
        const fits = await one.evaluate((it) => {
          const words = document.createRange();
          words.selectNodeContents(it);
          const frame = it.getBoundingClientRect();
          return [...words.getClientRects()].every(
            ({ left, right, top, bottom }) =>
              left >= frame.left &&
              right <= frame.right &&
              top >= frame.top &&
              bottom <= frame.bottom,
          );
        });
        expect(fits, `${await one.innerText()} ${game}, at ${size.width}`).toBe(true);
      }
    }
  };
  await open(page, '');
  await expect(oneDeck(page)).toBeVisible();
  expect(await names(page)).toHaveLength(4);
  await look('without a game');
  await page.evaluate((key) => localStorage.setItem(key, '{"version":1,"tenths":12345}'), BEST);
  const player = playedTo({}, 4, () => {});
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [GAME, player.memory.getItem(GAME)!.replace('"name":"Sam"', '"name":"Sam"')],
  );
  await page.reload();
  await expect(button(page, /^Carry on/)).toBeVisible();
  expect(await names(page)).toHaveLength(5);
  await expect(oneDeck(page)).toContainText('Your best: 20:34.5');
  await look('with a game');
  await page.setViewportSize(windowsFor(page)[0]!);
  await screenshot(page, info, 'title-with-a-deck');
});

test('a deck is in sight in every window at every moment, and nothing keeps anybody out of it', async ({
  page,
}) => {
  const check = async (what: string) => {
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [what, id, nodes[0]!.html])).toEqual([]);
  };
  const look = async (what: string) => {
    for (const size of windowsFor(page)) {
      await page.setViewportSize(size);
      await hasRoom(page, what);
      // The card that counts is all there, and nothing is on it.
      const card = page.locator('.deck-card').last();
      if ((await card.count()) === 0) continue;
      await expect(card).toBeInViewport({ ratio: 0.93 });
      const covered = await card.evaluate((one) => {
        const { left, top, width, height } = one.getBoundingClientRect();
        // Its rank and suit in the corner, and its middle.
        const spots = [
          [0.16, 0.14],
          [0.5, 0.5],
        ] as const;
        return spots.filter(([x, y]) => {
          const on = document.elementFromPoint(left + x * width, top + y * height);
          return !on || !one.contains(on);
        });
      });
      expect(covered, `${what}, at ${size.width}`).toEqual([]);
    }
    await check(what);
  };
  await settleChance(page, 110);
  await open(page, '?motion=reduced');
  await toTheDeck(page);
  await look('before the first card');
  await untilItCounts(page);
  await page.keyboard.press('Space');
  await expect.poll(() => turned(page)).toBe(1);
  await look('while the cards are turned');
  // With reduced motion no card flies, and no hand goes around.
  expect(await moving(page)).toEqual([]);
  const count = await turnOn(page, 0);
  await look('at the stop');
  await page.waitForTimeout(250);
  await answer(page, count + 40);
  await expect(page.locator('.again')).toBeVisible();
  await look('while the cards come again');
});

test('the keyboard is enough for all of it, and a screen reader hears each card and what’s asked', async ({
  page,
}) => {
  await settleChance(page, 120);
  const problems = await open(page, '');
  await expect(oneDeck(page)).toHaveAccessibleDescription('Against the clock');
  await expect(async () => {
    await tab(page);
    await expect(oneDeck(page)).toBeFocused({ timeout: 200 });
  }).toPass();
  await page.keyboard.press('Enter');
  await expect(button(page, /^Turn the first card/)).toBeFocused();
  const count = await turnOn(page);
  await expect(heardAtTheClock(page)).toHaveText(
    /^\w+ of (clubs|spades|hearts|diamonds)\. Stop there\. What’s the count\?$/,
  );
  await page.waitForTimeout(250);
  if (isPhone(page)) {
    await expect(page.getByRole('slider')).toBeFocused();
    for (let step = 0; step < Math.abs(count); step++) {
      await page.keyboard.press(count > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    await button(page, /^That’s it/).focus();
  } else await page.keyboard.type(String(count));
  await page.keyboard.press('Enter');
  await expect(button(page, /^Next card/)).toBeFocused();
  await page.waitForTimeout(250);
  const second = await turnOn(page, count);
  await give(page, second);
  await expect(button(page, /^Next card/)).toBeFocused();
  await page.waitForTimeout(250);
  const end = await turnOn(page, second);
  await page.waitForTimeout(250);
  if (isPhone(page)) {
    for (let step = 0; step < Math.abs(end); step++) {
      await page.keyboard.press(end > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    await button(page, /^That’s it/).focus();
  } else await page.keyboard.type(String(end));
  await page.keyboard.press('Enter');
  await expect(heardAtTheClock(page)).toHaveText(
    /seconds\. Every count was right\. That’s your time to beat\..* The last one is an? /,
  );
  await expect(button(page, 'Another deck')).toBeFocused();
  expect(problems).toEqual([]);
});

test('before level 4 everybody gets a deck of their own, and the story goes on whatever comes of it', async ({
  page,
}, info) => {
  // Somebody's own best time, which trying out a level by its address has nothing to do with.
  await page.addInitScript((key) => localStorage.setItem(key, '{"tenths":600}'), BEST);
  await settleChance(page, 14);
  const problems = await open(page, '?story=4&seed=13&motion=reduced');
  const after = async () => {
    await expect(line(page)).toContainText('Earl puts the deck back in its box');
    const said = await readScene(page);
    expect(said).toContain('Maybe I’m not wasting my coffee.');
    await expect(page.locator('.lesson-at')).toHaveText('1 of 3');
  };
  await expect(line(page)).toContainText('A week later.');
  expect(await readScene(page)).toContain('Your turn. Don’t hurry for my sake.');
  await expect(title(page)).toHaveText('A deck against the clock');
  await screenshot(page, info, 'deck-in-the-story');
  // Somebody who closes the page here is still here.
  await page.reload();
  await expect(title(page)).toHaveText('A deck against the clock');
  await countDown(page, [3, 0, -1]);
  await expect(result(page)).toContainText('With all of them right, it is.');
  await goOn(page, 'Go on');
  await after();
  // Nothing about it is in the saved game.
  expect(await saved(page, TRIAL)).not.toMatch(/tenths|stops/);

  // The next one is right, and only a best time among those of whoever tries things out. The level in
  // the address is enough for that, without a seed.
  await page.evaluate((key) => localStorage.removeItem(key), TRIAL);
  await page.goto('?story=4&motion=reduced');
  await expect(line(page)).toBeVisible();
  await readScene(page);
  await countDown(page);
  await expect(result(page)).toContainText('That’s your time to beat.');
  expect(await best(page)).toBe('{"tenths":600}');

  // And whoever skips it, before the first card or in the middle, hears the same.
  await page.evaluate((key) => localStorage.removeItem(key), TRIAL);
  await page.goto('?story=4&seed=13&motion=reduced');
  await expect(line(page)).toBeVisible();
  await readScene(page);
  await expect(button(page, /^Turn the first card/)).toBeFocused();
  await untilItCounts(page);
  await page.keyboard.press('Space');
  await expect.poll(() => turned(page)).toBe(1);
  await goOn(page, 'Skip this');
  await after();
  expect(problems).toEqual([]);
});

test('without a connection the deck says that it didn’t load, and leads back', async ({ page }) => {
  await page.addInitScript(hurry, 5);
  const problems = watchForProblems(page);
  await page.goto('');
  await expect(oneDeck(page)).toBeVisible();
  await page.context().setOffline(true);
  await press(page, oneDeck(page));
  await expect(title(page)).toHaveText('This didn’t load');
  await goOn(page, 'To the title');
  await expect(oneDeck(page)).toBeVisible();
  await page.context().setOffline(false);
  expect(
    problems.filter((one) => !/ERR_INTERNET|Failed to|Importing|internet|load/i.test(one)),
  ).toEqual([]);
});

test('a deck that’s settled by the address is none of the player’s own times, and never comes twice', async ({
  page,
}) => {
  await open(page, '?seed=15');
  await toTheDeck(page);
  const first = await turnOn(page);
  const stop = await turned(page);
  const card = await heardAtTheClock(page).innerText();
  // Going back and forth doesn't bring it again, or somebody could write its counts down.
  await goOn(page, 'To the title');
  await toTheDeck(page);
  const second = await turnOn(page);
  expect([second, await turned(page), await heardAtTheClock(page).innerText()]).not.toEqual([
    first,
    stop,
    card,
  ]);
  await goOn(page, 'To the title');
  await toTheDeck(page);
  await countDown(page);
  await expect(result(page)).toContainText('That’s your time to beat.');
  expect(await best(page)).toBeNull();
  await page.goto('');
  await expect(oneDeck(page)).toContainText('Against the clock');
});
