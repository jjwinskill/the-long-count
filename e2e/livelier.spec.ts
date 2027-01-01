import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { gradePlay } from '../src/counting/grade.ts';
import { dollars } from '../src/engine/money.ts';
import { fit, layoutFor } from '../src/table/layout.ts';
import type { Free } from '../src/ui/free-play/visit.ts';
import { answerAtOnce, lastAnswer } from '../src/ui/levels/at-once.ts';
import { Player } from '../src/ui/levels/testing/robot.ts';
import { button, isPhone, press, resizeTo } from './at-a-table.ts';
import { atTheTable, ears, heard, listen } from './hearing.ts';
import { answer, goOn, open, openAt, playedTo, saved, storyIn, TRIAL } from './in-a-level.ts';
import { line, moving, readScene } from './in-a-scene.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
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
const windowsFor = (page: Page) => (isPhone(page) ? PHONES : DESKTOPS);

const NAMES = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' } as const;
const PLAYS = ['hit', 'stand', 'double', 'split'] as const;
const word = (page: Page) => page.locator('.at-once p');
const streak = (page: Page) => page.locator('.streak');
const game = (page: Page) => page.locator('.game');
const now = async (page: Page) => storyIn(await saved(page, TRIAL));

/** A play that's allowed right now and wrong, if there is one. */
function wrongPlay({ sitting }: Player) {
  const { plays } = sitting!.view;
  const { table } = sitting!.saved;
  return PLAYS.find((play) => plays![play] === null && !gradePlay(table, play, null).right);
}

/** Somebody at this level who's about to make a mistake, and which. */
function aboutToSlip(level: number, seed: number) {
  const player = playedTo(
    {},
    level,
    (one) => one.playUntil(() => one.isAt('play') && wrongPlay(one) !== undefined),
    seed,
  );
  return { player, play: wrongPlay(player)! };
}

/** Somebody at this level who has had this many counts right in a row, and is asked for the next. */
const asked = (level: number, inARow: number, seed = 3) =>
  playedTo(
    {},
    level,
    (one) =>
      one.playUntil(() => {
        const check = one.sitting?.view.check;
        return check?.verdict === null && one.story.streak.inARow === inARow;
      }),
    seed,
  );

/**
 * A right answer is only there for a moment, and so is what's said about it. So the page writes down
 * every streak it shows, with whether there's a faster speed to get to, and whether there was ever a
 * word about a play.
 */
async function writeDown(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const streaks: { text: string; pips: number }[] = [];
    const seen = { streaks, words: 0 };
    Object.assign(window, { seen });
    new MutationObserver(() => {
      if (document.querySelector('.at-once')) seen.words += 1;
      const now = document.querySelector('.streak');
      const text = now?.textContent ?? '';
      const pips = now?.querySelectorAll('.streak-pips .full').length ?? 0;
      if (text && text !== streaks.at(-1)?.text) streaks.push({ text, pips });
    }).observe(document, { childList: true, subtree: true });
  });
}
interface Seen {
  streaks: { text: string; pips: number }[];
  words: number;
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: Seen }).seen);
const streaks = async (page: Page) => (await seen(page)).streaks;
/** What was heard while a right answer was on the screen. */
const heardWithIt = (page: Page) =>
  ears(page, ({ heard }) =>
    heard
      // The room and its music begin whenever they're loaded, which can be just then.
      .filter(({ file, answered }) => answered && !/^(room|music)/.test(file))
      .map(({ file }) => file.replace(/-\d+$/, '')),
  );

/** Nothing is heard before the first press. This one mutes the sound, and the next one takes it back. */
async function wakeUp(page: Page): Promise<void> {
  await press(page, button(page, 'Mute the sound'));
  await press(page, button(page, 'Turn the sound on'));
  await expect
    .poll(async () => (await heard(page)).some((file) => file.startsWith('room')))
    .toBe(true);
}

const count = async (page: Page) => (await now(page)).seat!.sitting.count.running;

/** Somebody at this level plays a hand wrong, and what's said about it is looked at in every window. */
async function slip(page: Page, info: TestInfo, level: 1 | 3): Promise<void> {
  const { player, play } = aboutToSlip(level, 6);
  const problems = await openAt(page, player, `?story=${level}`);
  await expect(button(page, NAMES[play])).toHaveAttribute('aria-disabled', 'false');
  await expect(word(page)).toHaveCount(0);
  // Until now it's Virgil's place, or nobody's.
  await expect(page.locator('.dealer-words')).toHaveCount(level === 1 ? 0 : 1);
  await press(page, button(page, NAMES[play]));
  await expect(word(page)).toBeVisible();
  // Both in one look, because the hand goes on, and in the end neither is there.
  const talking = await page.evaluate(() =>
    ['.at-once', '.dealer-words'].map((one) => document.querySelectorAll(one).length),
  );
  expect(talking).toEqual([1, 0]);
  const words = lastAnswer((await now(page)).card)!;
  const who = level === 1 ? 'Earl:' : 'Earl would say:';
  await expect(word(page)).toHaveText(`${who} “${words}”`);
  await screenshot(page, info, `at-once-level-${level}`);
  // The longest there is comes up when somebody can't pay for a split. It has to fit as well.
  const longest = `${who} “Soft 12 against a queen: hit, as you can’t split now. One card can’t bust it, and 12 only wins if the dealer busts.”`;
  // The settings hold everything still, so that there's time to look at it in every window.
  await press(page, button(page, 'Settings'));
  for (const size of windowsFor(page)) {
    await resizeTo(page, size);
    const box = (await page.locator('.at-once').boundingBox())!;
    const where = `level ${level}, at ${size.width} by ${size.height}`;
    expect(box.x >= 0 && box.y + box.height <= size.height + 0.5, where).toBe(true);
    // All of it can be read.
    const cut = await word(page).evaluate((one, longest) => {
      const said = one.innerHTML;
      const isCut = () => {
        const [text, frame] = [one, one.parentElement!].map((it) => it.getBoundingClientRect());
        return text!.top < frame!.top - 0.5 || text!.bottom > frame!.bottom + 0.5;
      };
      const now = isCut();
      one.textContent = longest;
      const then = isCut();
      one.innerHTML = said;
      return [now, then];
    }, longest);
    expect(cut, where).toEqual([false, false]);
    expect(
      await word(page).evaluate((one) => parseFloat(getComputedStyle(one).fontSize)),
      where,
    ).toBeGreaterThanOrEqual(12.9);
    // It's where no card, chip or number ever goes, and on no button and nothing else that's read.
    const layout = layoutFor(size.width, size.height);
    const { scale, x } = fit(layout, size);
    const free = layout.keptFree.answer[0]!;
    expect(box.x, where).toBeGreaterThanOrEqual(x + free.x * scale - 1);
    expect(box.y, where).toBeGreaterThanOrEqual(free.y * scale - 1);
    expect(box.x + box.width, where).toBeLessThanOrEqual(x + (free.x + free.w) * scale + 1);
    const on = await page
      .locator('.around .key, .around .plate, .around .cash, .around .note:not(:empty)')
      .evaluateAll(
        (all, mine) =>
          all.flatMap((one) => {
            const { left, right, top, bottom } = one.getBoundingClientRect();
            const apart =
              right <= mine.x + 0.5 ||
              left >= mine.x + mine.width - 0.5 ||
              bottom <= mine.y + 0.5 ||
              top >= mine.y + mine.height - 0.5;
            return apart || right === left ? [] : [one.textContent];
          }),
        box,
      );
    expect(on, where).toEqual([]);
  }
  await page.setViewportSize(windowsFor(page)[0]!);
  await press(page, button(page, 'Done'));
  expect(problems).toEqual([]);
}

test('a wrong play at Earl’s table gets a word at once, beside the cards and never on them', ({
  page,
}, info) => slip(page, info, 1));

test('a wrong play at the club gets what Earl would say, in Virgil’s place, and never on a card', ({
  page,
}, info) => slip(page, info, 3));

test('the word is there after closing the page, holds nothing up, and is gone before the count is asked for', async ({
  page,
}) => {
  const { player, play } = aboutToSlip(3, 9);
  const { dealt } = player.story.card;
  await openAt(page, player, '?story=3&motion=reduced');
  await press(page, button(page, NAMES[play]));
  await expect(word(page)).toBeVisible();
  const words = await word(page).innerText();
  await page.reload();
  await expect(word(page)).toHaveText(words);
  expect(await moving(page)).toEqual([]);
  // Nobody presses anything but what the hand needs, and it goes on by itself.
  await expect(async () => {
    if (await page.locator('.check').count()) return;
    const stand = button(page, 'Stand');
    if ((await stand.getAttribute('aria-disabled', { timeout: 500 })) === 'false') {
      await stand.click({ timeout: 500 });
    }
    await expect(page.locator('.check')).toBeVisible({ timeout: 300 });
  }).toPass();
  await expect(word(page)).toHaveCount(0);
  await answer(page, await count(page));
  await expect(page.locator('.verdict')).toContainText('Right.');
  await expect(word(page)).toHaveCount(0);
  await expect(button(page, /^(Deal|Same bet)/)).toBeVisible();
  await expect(word(page)).toHaveCount(0);
  expect((await now(page)).card.dealt).toBe(dealt);
});

test('from level 4 on a wrong play waits for the report card, and the tests say nothing until the end', async ({
  page,
}) => {
  const { player, play } = aboutToSlip(4, 6);
  await writeDown(page);
  await openAt(page, player, '?story=4');
  await press(page, button(page, NAMES[play]));
  // Once it has been written down, a word about it would be there.
  await expect.poll(async () => (await now(page)).card.wrong.length).toBeGreaterThan(0);
  expect(answerAtOnce((await now(page)).card.wrong.at(-1)!.note)).not.toBeNull();
  await expect(page.locator('.check')).toBeVisible();
  expect((await seen(page)).words).toBe(0);

  // The first hand of both tests is the same: 16 against a 6, and hitting it is wrong.
  for (const address of ['?lesson=skip-test', '?seed=7']) {
    await page.goto(address);
    if (address === '?seed=7') {
      await press(page, button(page, /^Begin in Reno/));
      await goOn(page, 'Take the test');
      await page.getByRole('textbox').fill('Quillon');
      await page.keyboard.press('Enter');
    } else await goOn(page, 'Test me');
    await expect(page.locator('.lesson-says')).toHaveText('Here’s your first. What do you do?');
    const first = await page.locator('.lesson-says').innerText();
    await expect(button(page, 'Hit')).toHaveAttribute('aria-disabled', 'false');
    await page.waitForTimeout(250);
    await press(page, button(page, 'Hit'));
    await expect(page.locator('.lesson-says')).not.toHaveText(first);
    await expect(page.locator('.lesson-says')).not.toHaveAttribute('data-sign', /./);
    expect((await seen(page)).words).toBe(0);
    expect(await page.locator('.lesson-says').innerText()).not.toMatch(/wrong|against|hit|stand/i);
  }
});

test('a second right count in a row is seen and heard, and nothing is said while it’s asked for', async ({
  page,
}) => {
  await page.addInitScript(listen);
  await writeDown(page);
  await openAt(page, asked(4, 1), '?story=4');
  await expect(page.locator('.check')).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-pace', 'slow');
  await wakeUp(page);
  // Until there's an answer, nobody hears how many it has been.
  expect(await streaks(page)).toEqual([]);
  await answer(page, await count(page));
  await expect.poll(() => streaks(page)).toEqual([{ text: '2 in a row', pips: 2 }]);
  await expect(page.locator('.check')).toHaveCount(0);
  expect(await heardWithIt(page)).toEqual(['chip-lands']);
  await expect(game(page)).toHaveAttribute('data-pace', 'slow');
});

test('a third one makes Virgil faster and says so, and he still is after closing the page', async ({
  page,
}, info) => {
  await page.addInitScript(listen);
  await writeDown(page);
  const problems = await openAt(page, asked(4, 2), '?story=4&motion=reduced');
  await expect(page.locator('.check')).toBeVisible();
  await wakeUp(page);
  await answer(page, await count(page));
  await expect
    .poll(() => streaks(page))
    .toEqual([{ text: '3 in a rowVirgil picks up the pace.', pips: 3 }]);
  await screenshot(page, info, 'streak');
  // It's as plain to see without any movement.
  expect(await moving(page)).toEqual([]);
  await expect(game(page)).toHaveAttribute('data-pace', 'medium');
  await expect.poll(() => heardWithIt(page)).toEqual(['chips-spill']);
  await page.reload();
  await expect(game(page)).toHaveAttribute('data-pace', 'medium');
  expect(problems).toEqual([]);
});

test('a wrong count ends it without a word of blame, and takes one speed back', async ({
  page,
}) => {
  await page.addInitScript(listen);
  await writeDown(page);
  await openAt(page, asked(4, 7), '?story=4&motion=reduced');
  await expect(page.locator('.check')).toBeVisible();
  await expect(game(page)).toHaveAttribute('data-pace', 'brisk');
  await wakeUp(page);
  await answer(page, (await count(page)) + 1);
  await expect(page.locator('.verdict')).toContainText('and you said');
  await expect(game(page)).toHaveAttribute('data-pace', 'medium');
  await expect(streak(page)).toHaveText('');
  await expect(page.locator('.again-note')).toHaveText('Virgil slows down a little.');
  const said = await page.locator('.check').innerText();
  expect(said).not.toMatch(/in a row|streak|lost|broke|ended|over|unfortunately|sorry/i);
  // A wrong answer is as quiet as ever.
  await page.waitForTimeout(300);
  expect(await atTheTable(page)).toEqual([]);
  // The next right one is only the first again, and says nothing about a row.
  await goOn(page, 'Show them all');
  await goOn(page, 'Next hand');
  await expect.poll(async () => (await now(page)).streak).toMatchObject({ inARow: 0, faster: 1 });
});

test('whatever is said about a wrong count after a long shoe is in the window, and inside its frame', async ({
  page,
}) => {
  // Two decks at level 8 with most of the cards out, all of them to go through again, and a dealer who
  // has something to slow down from.
  // Only the cards since the last right count come again, so it's those that have to be many.
  const isLong = ({ sitting }: Player) => {
    const { count, checks } = sitting!.saved;
    return count.seen.length - checks.settled > 80;
  };
  const long = playedTo({}, 8, (one) => one.playUntil(() => isTrueCount(one) && isLong(one)), 49);
  await openAt(page, long, '?story=8&motion=reduced');
  await expect(page.locator('.check')).toBeVisible();
  await answer(page, -19);
  await goOn(page, 'Show them all');
  expect(await page.locator('.again li').count()).toBeGreaterThan(80);
  await expect(page.locator('.again-note')).toHaveText('The dealer slows down a little.');
  await isAllInside(page);
});

test('the longest explanation of a wrong count leaves room for everything under it', async ({
  page,
}) => {
  // It was divided and rounded, and more than one answer was fine.
  const wordy = playedTo(
    { losesCount: 0.2 },
    6,
    (one) => one.playUntil(() => isTrueCount(one) && one.story.card.dealt === 28),
    19,
  );
  await openAt(page, wordy, '?story=6&motion=reduced');
  await expect(page.locator('.check')).toBeVisible();
  await answer(page, -3);
  await expect(page.locator('.verdict')).toHaveText(
    'It’s −5, and you said −3. The running count is −7, divided by 1½ decks, rounded down. Anything from −6 to −4 was fine.',
  );
  // While the cards come, and once they've all been.
  await isAllInside(page);
  await goOn(page, 'Show them all');
  await isAllInside(page);
});

/** Asked for the true count, with a dealer who has something to slow down from. */
function isTrueCount(one: Player): boolean {
  const { check } = one.sitting?.view ?? {};
  const isAsked = check?.verdict === null && check.question === 'true count';
  return isAsked && one.story.streak.faster > 0;
}

/** Everything that's said about a wrong count, in each window, and in one on a laptop that's low. */
async function isAllInside(page: Page): Promise<void> {
  const low = isPhone(page) ? [] : [{ width: 1024, height: 600 }];
  for (const size of [...windowsFor(page), ...low]) {
    await resizeTo(page, size);
    const out = await page.locator('.check').evaluate((panel) => {
      const frame = panel.getBoundingClientRect();
      const last = panel.querySelector('.again-note')!.getBoundingClientRect();
      const [next] = panel.querySelectorAll('.key-gold');
      const way = next!.getBoundingClientRect();
      return {
        'below the window': frame.bottom > innerHeight + 0.5,
        'above it': frame.top < -0.5,
        'under the frame': last.bottom > frame.bottom - 1,
        'a button that is too low': way.height < 43.9 || way.bottom > last.top + 0.5,
        // At least one whole row of cards.
        'no room for the cards': panel.querySelector('.again')!.clientHeight < 60,
      };
    });
    expect(
      Object.entries(out).filter(([, is]) => is),
      `at ${size.width} by ${size.height}`,
    ).toEqual([]);
  }
}

test('where every card waits for a tap, right counts in a row are only counted', async ({
  page,
}) => {
  await writeDown(page);
  await openAt(page, asked(2, 5), '?story=2');
  await expect(page.locator('.check')).toBeVisible();
  await answer(page, await count(page));
  // Nothing fills up on the way to a faster dealer, because there's none.
  await expect.poll(() => streaks(page)).toEqual([{ text: '6 in a row', pips: 0 }]);
  await expect(game(page)).toHaveAttribute('data-pace', 'tap');
  // A right answer goes away by itself.
  await expect(page.locator('.check')).toHaveCount(0);
  await press(page, button(page, 'Settings'));
  await expect(page.getByRole('dialog')).toContainText('At this level every card waits for you.');
});

test('the dealer can be kept at the level’s own speed, and what the settings say is so', async ({
  page,
}) => {
  const settings = page.getByRole('dialog');
  const dealer = page.getByRole('radiogroup', { name: 'Story dealer' });
  await writeDown(page);
  await openAt(page, asked(4, 5), '?story=4');
  await expect(game(page)).toHaveAttribute('data-pace', 'medium');
  await press(page, button(page, 'Settings'));
  await expect(settings).toContainText('Dealing speed: Medium');
  await expect(settings).toContainText('This level begins at Slow, and your counts did the rest.');
  await dealer.getByLabel('One speed').check();
  await expect(settings).toContainText('Dealing speed: Slow');
  await expect(settings).toContainText('That’s this level’s speed, and the only one now.');
  await press(page, button(page, 'Done'));
  await expect(game(page)).toHaveAttribute('data-pace', 'slow');
  // The sixth in a row is still something, but nobody goes faster for it.
  await answer(page, await count(page));
  await expect.poll(() => streaks(page)).toEqual([{ text: '6 in a row', pips: 0 }]);
  await expect(game(page)).toHaveAttribute('data-pace', 'slow');
  await expect(button(page, /^(Deal|Same bet)/)).toBeVisible();
  // It's for the whole game: a new level goes by it too, and the title says how it is.
  await press(page, button(page, 'Settings'));
  await dealer.getByLabel('Speeds up').check();
  await expect(settings).toContainText('Dealing speed: Brisk');
  await press(page, button(page, 'Done'));
  await expect(game(page)).toHaveAttribute('data-pace', 'brisk');
  await page.goto('');
  await press(page, button(page, 'Settings'));
  await expect(settings).toContainText('In Free Play. In the Story each level begins with its own');
  await expect(dealer.locator('label:has(input:checked)')).toHaveText('Speeds up');
});

test('Free Play stays at the speed that was picked, however many counts are right', async ({
  page,
}) => {
  const FREE = 'the-long-count.free-play';
  await writeDown(page);
  await open(page, '?free-play&seed=5', 10);
  const goTo = async (name: string) => {
    if (isPhone(page)) await page.getByRole('tab', { name }).tap();
  };
  const choose = (name: string, choice: string) =>
    page.getByRole('radiogroup', { name, exact: true }).getByLabel(choice, { exact: true }).check();
  await goTo('Table');
  await choose('Decks', '1');
  await choose('Dealing speed', 'Brisk');
  await goTo('Help');
  await choose('Count checks', 'Every hand');
  await goOn(page, 'Sit down');
  await expect(button(page, 'Deal')).toBeVisible();
  const right = async () => {
    const free = JSON.parse((await saved(page, FREE)).split('\n')[1]!) as Free;
    return free.seat!.sitting.count.running;
  };
  for (let hands = 0; hands < 4; hands++) {
    await press(page, page.locator('.key-chip').first());
    await press(page, page.locator('.key-deal'));
    await expect(async () => {
      if (await page.locator('.check').count()) return;
      const move = page.locator('.key-stand[aria-disabled="false"], .key-decline').first();
      await move.click({ timeout: 200 }).catch(() => {});
      await expect(page.locator('.check')).toBeVisible({ timeout: 200 });
    }).toPass();
    await answer(page, await right());
    await expect(page.locator('.key-deal')).toBeVisible();
    await expect(game(page)).toHaveAttribute('data-pace', 'brisk');
  }
  const { seat } = JSON.parse((await saved(page, FREE)).split('\n')[1]!) as Free;
  expect(seat!.sitting.checks.settled).toBeGreaterThan(0);
  expect(await streaks(page)).toEqual([]);
});

test('somebody who goes broke in Reno with a debt already hears both amounts, each in its place', async ({
  page,
}) => {
  // What whoever begins there owes from the first hand on.
  const player = playedTo({ allIn: true }, 6, (one) => {
    Object.assign(one.story, { owes: dollars(1_800) });
    one.playToTable('broke');
  });
  const problems = await openAt(page, player, '?story=6&motion=reduced');
  await expect(line(page)).toBeVisible();
  const said = await readScene(page);
  // Each sentence with money in it, without who says it, which is there for a screen reader.
  const sentences = (said.match(/[^.:?!]*\$[^.?!]*\./g) ?? []).map((one) => one.trim());
  expect(sentences).toEqual([
    'There’s $1,000 in that newspaper.',
    'That’s $2,800 you owe me, all told.',
  ]);
  await expect(page.locator('.cash')).toHaveText('Cash $1,000');
  // Whoever has skipped it is told the same.
  await expect(page.locator('.news')).toContainText('Earl lent you $1,000. You owe him $2,800');
  expect(problems).toEqual([]);
});
