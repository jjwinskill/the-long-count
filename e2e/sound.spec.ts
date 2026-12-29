import { expect, test, type Locator, type Page } from '@playwright/test';
import { RECORDINGS } from '../src/audio/recordings.ts';
import { PATIENCE } from '../src/audio/sound.ts';
import { Player } from '../src/ui/levels/testing/robot.ts';
import { screenshot } from './screenshot.ts';

// What's drawn doesn't matter here, so the pipeline may as well draw it quickly.
test.use({ deviceScaleFactor: 1 });

/** What the browser was asked to play. */
interface Ears {
  heard: { file: string; loop: boolean; stopped: boolean }[];
  contexts: AudioContext[];
}

/** A recording that the page asked for, and when. */
interface Asked {
  file: string;
  at: number;
  tableIsUp: boolean;
}

/**
 * Runs in the page before anything else, and writes down everything that's asked of the browser's
 * own audio. It knows a recording by the address it came from, so it needs nothing from the game.
 */
function listen(): void {
  const ears: Ears = { heard: [], contexts: [] };
  Object.assign(window, { ears });
  const names = new WeakMap<object, string>();
  const pass = (from: object, to: object) => {
    const name = names.get(from);
    if (name) names.set(to, name);
  };
  /* eslint-disable @typescript-eslint/unbound-method -- They're called on what they belong to. */
  const { arrayBuffer } = Response.prototype;
  Response.prototype.arrayBuffer = async function () {
    const bytes = await arrayBuffer.call(this);
    names.set(bytes, /([^/]+)\.mp3$/.exec(this.url)?.[1] ?? this.url);
    return bytes;
  };
  const { slice } = ArrayBuffer.prototype;
  ArrayBuffer.prototype.slice = function (...part) {
    const copy = slice.apply(this, part);
    pass(this, copy);
    return copy;
  };
  const Real = window.AudioContext;
  const { decodeAudioData } = BaseAudioContext.prototype;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    const name = names.get(bytes) ?? '';
    const buffer = await decodeAudioData.call(this, bytes);
    names.set(buffer, name);
    return buffer;
  };
  const { start } = AudioBufferSourceNode.prototype;
  const { stop } = AudioScheduledSourceNode.prototype;
  /* eslint-enable @typescript-eslint/unbound-method */
  AudioBufferSourceNode.prototype.start = function (...when) {
    const one = { file: names.get(this.buffer!)!, loop: this.loop, stopped: false };
    ears.heard.push(one);
    this.stop = (...at) => {
      one.stopped = true;
      stop.apply(this, at);
    };
    start.apply(this, when);
  };
  window.AudioContext = class extends Real {
    constructor(options?: AudioContextOptions) {
      super(options);
      ears.contexts.push(this);
    }
  };
}

const ears = <T>(page: Page, look: (ears: Ears) => T): Promise<T> =>
  page.evaluate(`(${String(look)})(window.ears)`);
/** The files that were played so far, in order. */
const heard = (page: Page) => ears(page, ({ heard }) => heard.map(({ file }) => file));
/** The same without the room and the music, and without which of its recordings each was. */
const atTheTable = async (page: Page) =>
  (await heard(page))
    .filter((file) => !/^(room|music)/.test(file))
    .map((file) => file.replace(/-\d+$/, ''));
/** `running`, `suspended`, or `none` when the game hasn't opened any audio yet. */
const audio = (page: Page) => ears(page, ({ contexts }) => contexts.at(-1)?.state ?? 'none');

/** Opens a page with ears, and collects anything that goes wrong or gets a warning. */
async function open(page: Page, address: string): Promise<string[]> {
  const problems: string[] = [];
  page.on('console', (message) => {
    const about = message.text();
    // The graphics driver talks to itself.
    if (['error', 'warning'].includes(message.type()) && !/GL Driver Message/.test(about)) {
      problems.push(about);
    }
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.addInitScript(listen);
  await page.goto(address);
  return problems;
}

const isPhone = (page: Page) => page.viewportSize()!.height < 520;
const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });

async function press(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  await expect(target).not.toHaveAttribute('aria-disabled', 'true');
  if (isPhone(page)) await target.tap();
  else await target.click();
}

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
async function pressSoon(page: Page, name: string): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(500);
  await press(page, button(page, name));
}

/** The first tap, on a chip. The small sounds are all there once the room is heard, because it waits for them. */
async function wakeUp(page: Page): Promise<void> {
  await press(page, button(page, /^Add \$25/));
  await expect.poll(() => heard(page)).toContainEqual(expect.stringMatching(/^room/));
  // The chip from this very tap may still be in the air.
  await expect(page.getByRole('list', { name: 'On the table' })).toContainText('$25');
  // Two of the same sound at nearly the same moment are heard as one, and a test is quicker than a
  // player.
  await page.waitForTimeout(200);
}

/** One player who stands on 19, and a dealer who turns over 16, draws a ten and busts. */
const A_HAND = '?table&town=hot-springs&others=0&pace=full&checks=never&shoe=10 6 9 10 10';

test('nothing is opened, heard or complained about before the first tap', async ({ page }) => {
  const small = RECORDINGS.filter((one) => 'plays' in one).length;
  let fetched = 0;
  page.on('requestfinished', (request) => {
    if (request.url().includes('/sounds/')) fetched += 1;
  });
  const problems = await open(page, A_HAND);
  await expect(button(page, 'Deal')).toBeVisible();
  await expect.poll(() => fetched).toBe(small);
  // Moving the mouse isn't a wish for sound.
  await page.mouse.move(200, 200);
  await page.mouse.move(400, 300);
  await page.waitForTimeout(500);
  expect(await audio(page)).toBe('none');
  expect(await heard(page)).toEqual([]);

  await wakeUp(page);
  expect(await audio(page)).toBe('running');
  expect(problems).toEqual([]);
});

test('a card slides and then snaps, chips land, and the dealer sweeps up', async ({ page }) => {
  await open(page, A_HAND);
  await wakeUp(page);
  const before = (await atTheTable(page)).length;
  const since = async () => (await atTheTable(page)).slice(before);
  // Another chip, now that there's nothing left to load.
  await press(page, button(page, /^Add \$25/));
  await expect.poll(since).toEqual(['chip-lands']);
  await press(page, button(page, 'Deal'));
  const card = ['card-slides', 'card-lands'];
  const dealt = ['chip-lands', ...card, ...card, ...card, ...card];
  await expect.poll(since).toEqual(dealt);
  await press(page, button(page, 'Stand'));
  const played = [...dealt, 'card-turns', 'card-lands', ...card, 'chips-spill', 'cards-gathered'];
  await expect.poll(since).toEqual(played);

  const files = (await heard(page)).filter((file) => /^card-(slides|lands)/.test(file));
  const lands = files.filter((file) => file.startsWith('card-lands'));
  const slides = files.filter((file) => file.startsWith('card-slides'));
  for (const all of [lands, slides]) {
    expect(all.filter((file, at) => file === all[at - 1])).toEqual([]);
  }
});

test('a tip is a chip like any other, and the next table brings its sound along', async ({
  page,
}) => {
  // The chosen cards are only for the first table. At the next one a blackjack would end the hand
  // right away, and that sounds different.
  await open(page, `${A_HAND}&seed=1`);
  await wakeUp(page);
  const before = (await atTheTable(page)).length;
  const since = async () => (await atTheTable(page)).slice(before);
  await press(page, button(page, /^Tip \$25/));
  await expect.poll(since).toEqual(['chip-lands']);

  await press(page, button(page, /^Walk away/));
  // A tap right away doesn't count there, so that nobody leaves by accident.
  await page.waitForTimeout(500);
  await press(page, button(page, 'Another table'));
  await press(page, button(page, /^Add \$25/));
  // The dealer puts one card aside as they sit down, and then there's their chip.
  const arrived = ['chip-lands', 'card-lands', 'chip-lands'];
  await expect.poll(since).toEqual(arrived);
  await press(page, button(page, 'Deal'));
  const card = ['card-slides', 'card-lands'];
  // Once each, so the table that was left behind has gone quiet.
  await expect.poll(since).toEqual([...arrived, ...card, ...card, ...card, ...card]);
  // It's the same room, so that has just gone on.
  expect((await heard(page)).filter((file) => file.startsWith('room'))).toEqual(['room-club']);
  expect(await audio(page)).toBe('running');
});

test('every level has the sound of the room it’s played in, on its page and at its table', async ({
  page,
}) => {
  const rooms = { 1: 'room-kitchen', 3: 'room-club', 6: 'room-reno', 9: 'room-casino' };
  for (const [level, room] of Object.entries(rooms)) {
    await open(page, `?story=${level}&straight&seed=1`);
    // The first tap is on the way to the table, so its page has the sound first.
    await pressSoon(page, 'Sit down');
    await expect(button(page, 'Deal')).toBeVisible();
    await press(page, page.getByRole('button', { name: /^Add / }).first());
    await expect.poll(() => heard(page)).toContain(room);
    await page.waitForTimeout(300);
    const all = (await heard(page)).filter((file) => file.startsWith('room'));
    expect([level, ...new Set(all)]).toEqual([level, room]);
  }
  // And a lesson is given in the room that it's for.
  await open(page, '?lesson=doubling&motion=reduced');
  await pressSoon(page, 'Hit');
  await expect.poll(() => heard(page)).toContain('room-kitchen');
});

test('the title, the name and the question before starting over have the sound of the kitchen', async ({
  page,
}) => {
  const rooms = async () => new Set((await heard(page)).filter((file) => file.startsWith('room')));
  await open(page, '');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await page.waitForTimeout(500);
  // The first tap is on the title itself, so it's the title that begins the sound.
  await page.getByRole('main').click({ position: { x: 300, y: 60 } });
  await expect.poll(rooms).toEqual(new Set(['room-kitchen']));
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Sam');
  await press(page, button(page, 'That’s me'));
  await expect(page.locator('.scene-line')).toBeVisible();
  // A scene brings the sound of its own place, and not of the level's.
  await page.goto('?story=6&before=opening');
  await expect(page.locator('.scene-line')).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByRole('main').click({ position: { x: 300, y: 150 } });
  await expect.poll(rooms).toEqual(new Set(['room-kitchen']));
  // Now there's a game to ask about.
  await page.goto('');
  await pressSoon(page, 'Start over');
  await expect(button(page, 'Keep my game')).toBeVisible();
  await expect.poll(rooms).toEqual(new Set(['room-kitchen']));
  await page.waitForTimeout(500);
  expect(await rooms()).toEqual(new Set(['room-kitchen']));
});

test('mute is one tap away, takes effect at once, and is remembered', async ({ page }, info) => {
  await open(page, A_HAND);
  await wakeUp(page);
  const mute = button(page, 'Mute the sound');
  const { width, height } = (await mute.boundingBox())!;
  expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
  if (isPhone(page)) await mute.tap();
  else await page.keyboard.press('q');
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  await expect.poll(() => audio(page)).toBe('suspended');
  const before = await heard(page);
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
  await screenshot(page, info, 'muted');
  expect(await heard(page)).toEqual(before);

  // Next time it's still muted, so there's nothing to download either.
  const asked: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/sounds/')) asked.push(request.url());
  });
  await page.reload();
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
  expect(await heard(page)).toEqual([]);
  expect(asked).toEqual([]);

  // And one more tap brings everything back.
  await press(page, button(page, 'Turn the sound on'));
  await expect.poll(() => heard(page)).toEqual(['room-club']);
  await expect.poll(() => audio(page)).toBe('running');
});

test('the volumes are set by keyboard or finger, and remembered', async ({ page }, info) => {
  await open(page, A_HAND);
  await press(page, button(page, 'Settings'));
  const music = page.getByRole('slider', { name: 'Music' });
  const room = page.getByRole('slider', { name: 'The room' });
  await expect(music).toHaveAttribute('aria-valuetext', '7 of 10');
  await music.focus();
  await page.keyboard.press('Home');
  await expect(music).toHaveAttribute('aria-valuetext', 'Off');
  await room.focus();
  await page.keyboard.press('ArrowRight');
  await expect(room).toHaveAttribute('aria-valuetext', '8 of 10');
  // In a form, this would close it.
  await page.keyboard.press('Enter');
  await expect(room).toBeVisible();
  // The licenses want people to be able to find out who made it all.
  await expect(page.getByRole('link', { name: 'Who made these sounds' })).toHaveAttribute(
    'href',
    '?sounds',
  );
  await screenshot(page, info, 'sound-settings');
  await page.getByRole('checkbox', { name: 'Mute everything' }).check();
  await press(page, button(page, 'Done'));
  await expect(button(page, 'Turn the sound on')).toBeVisible();

  await page.reload();
  await press(page, button(page, 'Settings'));
  await expect(music).toHaveAttribute('aria-valuetext', 'Off');
  await expect(room).toHaveAttribute('aria-valuetext', '8 of 10');
  await expect(page.getByRole('slider', { name: 'Cards and chips' })).toHaveValue('7');
  await expect(page.getByRole('checkbox', { name: 'Mute everything' })).toBeChecked();
});

test('muting does nothing else, however it’s pressed', async ({ page }) => {
  await open(page, '?scene=opening&at=2.1&motion=reduced');
  const at = () => new URL(page.url()).searchParams.get('at');
  await button(page, 'Mute the sound').focus();
  // Holding a key down is one press, and it turns no page.
  await page.keyboard.down('Enter');
  for (let again = 0; again < 9; again++) await page.keyboard.down('Enter');
  await page.keyboard.up('Enter');
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(button(page, 'Mute the sound')).toBeVisible();
  expect(at()).toBe('2.1');

  if (isPhone(page)) return;
  // On a desktop it's a letter, and the only one that an answer to a count check takes.
  await page.goto(A_HAND.replace('never', 'every-hand'));
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  const typed = page.getByRole('textbox', { name: 'Your answer' });
  await expect(typed).toBeFocused();
  // Held down, it's still one press, and no letter gets through.
  for (let again = 0; again < 5; again++) await page.keyboard.down('q');
  await page.keyboard.up('q');
  await expect(button(page, 'Turn the sound on')).toBeVisible();
  await expect(typed).toHaveValue('0');
});

test('muting it in one tab mutes it in the other', async ({ page, context }) => {
  await open(page, A_HAND);
  await wakeUp(page);
  const other = await context.newPage();
  await other.goto(A_HAND);
  await press(other, button(other, 'Mute the sound'));
  await expect(button(page, 'Turn the sound on')).toBeAttached();
  await expect.poll(() => audio(page)).toBe('suspended');
});

test('a browser with no audio at all still plays', async ({ page }) => {
  const problems: string[] = [];
  page.on('pageerror', (error) => problems.push(error.message));
  await page.addInitScript(() => Object.assign(window, { AudioContext: undefined }));
  await page.goto(A_HAND);
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Settings'));
  await page.getByRole('slider', { name: 'Music' }).press('Home');
  await press(page, button(page, 'Done'));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(page.locator('.cash')).toHaveText('Cash $2,025');
  expect(problems).toEqual([]);
});

test('a browser that keeps nothing still plays, and still mutes', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
  });
  const problems = await open(page, A_HAND);
  await wakeUp(page);
  await press(page, button(page, 'Mute the sound'));
  await expect.poll(() => audio(page)).toBe('suspended');
  await press(page, button(page, 'Turn the sound on'));
  await expect.poll(() => audio(page)).toBe('running');
  expect(problems).toEqual([]);
});

test('the table is up before any recording is asked for, and doesn’t wait for one', async ({
  page,
}) => {
  // None of them ever comes.
  await page.route('**/sounds/*', () => {});
  // By the page's own clock, so that a slow computer makes no difference.
  await page.addInitScript(() => {
    const asked: Asked[] = [];
    Object.assign(window, { asked });
    const get = window.fetch.bind(window);
    window.fetch = (what, how) => {
      const file = typeof what === 'string' && what.split('/sounds/')[1];
      const tableIsUp = document.querySelector('canvas') !== null;
      if (file) asked.push({ file, at: performance.now(), tableIsUp });
      return get(what, how);
    };
  });
  await open(page, A_HAND);
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(page.locator('.cash')).toHaveText('Cash $2,025');
  const asked: Asked[] = await page.evaluate('window.asked');
  expect(asked.length).toBeGreaterThan(0);
  expect(asked.filter(({ tableIsUp }) => !tableIsUp)).toEqual([]);
  // The rooms and the music are bigger. They wait for the small ones until it's clear that those
  // aren't coming, which may be by now.
  const early = ({ at }: Asked) => at - asked[0]!.at < PATIENCE - 100;
  expect(asked.filter((one) => /^(room|music)/.test(one.file) && early(one))).toEqual([]);
});

test('with no recordings at all, the game carries on in silence', async ({ page }) => {
  await page.route('**/sounds/*', (route) => route.abort());
  const problems = await open(page, A_HAND);
  await press(page, button(page, /^Add \$25/));
  await press(page, button(page, 'Deal'));
  await press(page, button(page, 'Stand'));
  await expect(page.locator('.cash')).toHaveText('Cash $2,025');
  expect(await heard(page)).toEqual([]);
  // The browser notes each file it couldn't get. The game itself has nothing to add.
  expect(problems.filter((problem) => !/^Failed to load resource/.test(problem))).toEqual([]);
});

test('the settings, an upright phone and another tab all quiet it, until they’re gone', async ({
  page,
}) => {
  await open(page, A_HAND);
  await wakeUp(page);
  const hide = (hidden: boolean) =>
    page.evaluate((now) => {
      Object.defineProperty(document, 'hidden', { value: now, configurable: true });
      document.dispatchEvent(new Event('visibilitychange'));
    }, hidden);
  const { width, height } = page.viewportSize()!;
  const reasons: [on: () => Promise<unknown>, off: () => Promise<unknown>][] = [
    [() => press(page, button(page, 'Settings')), () => press(page, button(page, 'Done'))],
    [() => hide(true), () => hide(false)],
  ];
  if (isPhone(page)) {
    reasons.push([
      () => page.setViewportSize({ width: height, height: width }),
      () => page.setViewportSize({ width, height }),
    ]);
  }
  for (const [on, off] of reasons) {
    await expect.poll(() => audio(page)).toBe('running');
    await on();
    await expect.poll(() => audio(page)).toBe('suspended');
    await off();
  }
  await expect.poll(() => audio(page)).toBe('running');
});

test('a count check is silent, whether the answer is right or wrong', async ({ page }) => {
  // With this seed the first two checks ask for the running count.
  await open(page, `${A_HAND.replace('never', 'every-hand')} J 6 9 Q K&seed=78`);
  await wakeUp(page);
  // The count is −2 after the first hand, and −4 after the second.
  for (const [said, verdict] of [
    [-2, 'Right.'],
    [-3, 'and you said −3'],
  ] as const) {
    if (said === -3) await press(page, button(page, /^Same bet/));
    await press(page, button(page, 'Deal'));
    await press(page, button(page, 'Stand'));
    await expect(page.getByRole('heading', { level: 2 })).toHaveText('What’s the running count?');
    const before = await atTheTable(page);
    // Hold on to what comes of it, because a right answer goes away by itself.
    await page.evaluate(() => {
      const seen = new MutationObserver(() => {
        const said = document.querySelector('.verdict')?.textContent;
        if (!said) return;
        const { heard } = (window as unknown as { ears: Ears }).ears;
        Object.assign(window, { verdict: { said, heard: heard.map(({ file }) => file) } });
        seen.disconnect();
      });
      seen.observe(document, { childList: true, subtree: true });
    });
    await answer(page, said);
    const seen = () =>
      page.evaluate(
        () => (window as unknown as { verdict?: { said: string; heard: string[] } }).verdict,
      );
    await expect.poll(async () => (await seen())?.said).toContain(verdict);
    const then = (await seen())!.heard.filter((file) => !/^(room|music)/.test(file));
    expect(then.map((file) => file.replace(/-\d+$/, ''))).toEqual(before);
    await page.evaluate(() => Object.assign(window, { verdict: undefined }));
  }
});

/** Answers a count check with a number below 0. */
async function answer(page: Page, count: number): Promise<void> {
  if (!isPhone(page)) {
    await page.keyboard.type(String(count));
    await page.keyboard.press('Enter');
    return;
  }
  const strip = page.getByRole('slider');
  await strip.getByText(`−${-count}`, { exact: true }).tap();
  await expect(strip).toHaveAttribute('aria-valuenow', String(count));
  await page.getByRole('button', { name: /^That’s it/ }).tap();
}

test('each place in a scene brings its own room and music, and the last one goes', async ({
  page,
}) => {
  const problems = await open(page, '?scene=last-night&at=4.1&motion=reduced');
  await expect(button(page, 'Mute the sound')).toBeVisible();
  const at = () => new URL(page.url()).searchParams.get('at') ?? '';
  /** Reads on until this picture is up. */
  const readTo = async (picture: number) => {
    for (let line = 0; line < 30 && !at().startsWith(`${picture}.`); line++) {
      const now = at();
      // A new line takes no press for a moment, so press until it does.
      await expect(async () => {
        const replies = page.getByRole('group', { name: 'What do you say?' });
        if (await replies.isVisible())
          await replies.getByRole('button').first().click({ timeout: 1_000 });
        else await button(page, /^Next/).click();
        expect(at()).not.toBe(now);
      }).toPass();
    }
  };
  expect(await audio(page)).toBe('none');
  await readTo(5);
  // Out behind the club there's only the street.
  await expect.poll(() => heard(page)).toEqual(['room-street']);
  // The black picture is silent.
  await readTo(6);
  await expect
    .poll(() => ears(page, ({ heard }) => heard.every(({ stopped }) => stopped)))
    .toBe(true);
  await readTo(7);
  await expect.poll(() => heard(page)).toEqual(['room-street', 'room-kitchen', 'music-kitchen']);
  await press(page, button(page, 'Mute the sound'));
  await expect.poll(() => audio(page)).toBe('suspended');
  expect(problems).toEqual([]);
});

test('a word with Earl on the street sounds like the street, and then the casino is back', async ({
  page,
}) => {
  // Somebody who has just lost everything at level 9.
  const broke = new Player({ allIn: true }, 9, 41);
  broke.playToTable('broke');
  await page.addInitScript(
    (saved) => localStorage.setItem('the-long-count.trial', saved),
    [...broke.memory.texts.values()][0],
  );
  const problems = await open(page, '?story=9&pace=full&motion=reduced');
  const rooms = async () => (await heard(page)).filter((file) => file.startsWith('room'));
  await expect(page.locator('.scene-line')).toBeVisible();
  await page.waitForTimeout(500);
  await page.locator('.scene').click({ position: { x: 300, y: 150 } });
  await expect.poll(rooms).toEqual(['room-street']);
  await press(page, button(page, /^Skip/));
  await expect(page.locator('.cash')).toHaveText('Cash $2,000');
  await expect.poll(rooms).toEqual(['room-street', 'room-casino']);
  expect(problems).toEqual([]);
});

test('the list plays every recording by itself, with its credit beside it', async ({
  page,
}, info) => {
  const problems = await open(page, '?sounds');
  await expect(page.getByRole('heading', { name: 'Every sound in The Long Count' })).toBeVisible();
  await screenshot(page, info, 'sounds');
  expect(await audio(page)).toBe('none');
  const files = RECORDINGS.map(({ file }) => file);
  for (const file of files) {
    const row = page.getByRole('listitem').filter({ has: button(page, `Play ${file}`) });
    await expect(row.getByRole('link', { name: /^CC/ }).first()).toHaveAttribute(
      'href',
      /^https:\/\/creativecommons\.org\//,
    );
    await button(page, `Play ${file}`).click();
    await expect.poll(async () => (await heard(page)).at(-1)).toBe(file);
  }
  expect(await heard(page)).toEqual(files);
  // One at a time, and a room also from just before it goes around again.
  await button(page, 'Play the join of room-reno').click();
  await expect.poll(async () => (await heard(page)).at(-1)).toBe('room-reno');
  await button(page, 'Stop the join of room-reno').click();
  await expect.poll(() => ears(page, ({ heard }) => heard.at(-1)!.stopped)).toBe(true);
  const longOnes = (all: Ears['heard']) => all.filter(({ loop, stopped }) => loop && !stopped);
  expect(longOnes(await ears(page, ({ heard }) => heard))).toEqual([]);
  expect(problems).toEqual([]);
});

test('the credits go out with the game, beside the recordings', async ({ request }) => {
  const credits = await request.get('sounds/credits.md');
  expect(credits.status()).toBe(200);
  const text = await credits.text();
  for (const { file } of RECORDINGS) {
    // A run of recordings is named by its first and its last.
    expect(text).toContain(
      `\`${file.replace(/-\d+$/, (number) => (/^-\d$/.test(number) ? '-1' : number))}\``,
    );
  }
  expect(await (await request.get('sounds/README.txt')).text()).toContain('not under the MIT');
});
