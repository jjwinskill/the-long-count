import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { RUNNING_COUNT_BETS } from '../src/counting/bets.ts';
import { cardsLeft, decksLeft, trueCount } from '../src/counting/true-count.ts';
import { seededRandom } from '../src/engine/shuffle.ts';
import { findLevel } from '../src/progress/levels.ts';
import { SaveSlot } from '../src/progress/save.ts';
import { signed } from '../src/table/words.ts';
import { decksText } from '../src/ui/game/wording.ts';
import { decksToCount, HANDS_EACH, SAYS } from '../src/ui/lessons/reno-test.ts';
import { HANDS } from '../src/ui/lessons/skip-test.ts';
import { tableFor } from '../src/ui/lessons/table-for.ts';
import { rulePages } from '../src/ui/levels/rules.ts';
import { RULE_HANDS } from '../src/ui/levels/rule-hands.ts';
import { Memory } from '../src/ui/levels/testing/robot.ts';
import { comingAfter, RENO_BRINGS } from '../src/ui/levels/words.ts';
import { button, cards, isPhone, press, resizeTo } from './at-a-table.ts';
import {
  cash,
  GAME,
  goOn,
  open,
  openAt,
  playedTo,
  playOut,
  robotPlaysOn,
  saved,
  storyIn,
  TRIAL,
} from './in-a-level.ts';
import { give, giveBet, giveCount, LESSONS, PLAY_NAMES, through, words } from './in-a-lesson.ts';
import { line, readScene } from './in-a-scene.ts';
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

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const reno = findLevel(6);
const LESSONS_HERE = ['why-divide', 'round-down', 'the-new-bets', 'two-numbers'];

/** Opens a browser as somebody's was left, but only the first time. */
async function openWith(page: Page, kept: Record<string, string>, address: string) {
  await page.addInitScript((kept) => {
    // Between two addresses there's an empty page, which has no storage.
    if (!location.protocol.startsWith('http') || sessionStorage.getItem('begun')) return;
    sessionStorage.setItem('begun', 'yes');
    for (const [key, text] of Object.entries(kept)) localStorage.setItem(key, text);
  }, kept);
  return open(page, address, 12);
}

/** The rule card, page by page, and the hands to try after it. */
async function throughTheCard(page: Page): Promise<void> {
  await expect(title(page)).toHaveText('The house rules');
  const pages = rulePages(reno);
  for (const [at, { rule }] of pages.entries()) {
    await expect(page.locator('.house-rule').getByRole('heading')).toHaveText(rule);
    await goOn(page, at === pages.length - 1 ? 'Try a hand' : 'Next');
  }
  const hand = RULE_HANDS.reno!;
  for (const at of hand.steps.keys()) await through(page, hand, at);
}

/** What the first release left in a browser, and a game from the test version before it. */
const BROWSERS = {
  'the first release': JSON.parse(
    readFileSync('src/ui/testing/releases/first-release/waiting-for-the-next-town.json', 'utf8'),
  ) as Record<string, string>,
  'the test version': {
    [GAME]: readFileSync('src/ui/levels/testing/saves/version-1-in-a-hand.txt', 'utf8'),
  },
};

test('a game that the first release left waiting for Reno goes on through level 6, to what’s next', async ({
  page,
}, info) => {
  test.slow();
  // As it was while level 7 was still being built.
  const address = '?pace=full&motion=reduced&finished=6';
  const problems = await openWith(page, BROWSERS['the first release'], address);
  const before = storyIn(await saved(page, GAME));
  await press(page, button(page, 'Carry on, Sam'));

  await expect(line(page)).toContainText('Reno, the second week of April.');
  await page.waitForTimeout(400);
  await screenshot(page, info, 'arriving-in-reno');
  const arrived = await readScene(page);
  expect(arrived).toContain('You don’t touch a card.');
  expect(arrived).toContain('read what’s printed on the felt');
  await throughTheCard(page);
  await expect(line(page)).toBeVisible();
  const met = await readScene(page);
  expect(met).toContain('Hello, Sam. Talked to any nice policemen lately?');
  expect(met).toContain('One week, Sam. I’ll teach you to divide.');
  for (const name of LESSONS_HERE) {
    const script = LESSONS.get(name)!;
    await expect(title(page)).toHaveText(script.title);
    for (const at of script.steps.keys()) await through(page, script, at);
  }

  // Every dollar came along, and nothing's owed that wasn't.
  const now = storyIn(await saved(page, GAME));
  expect([now.level, now.step, now.cash, now.owes]).toEqual([
    6,
    'lesson',
    before.cash,
    before.owes,
  ]);
  await expect(page.locator('.screen-title')).toContainText('Level 6');
  await expect(page.locator('.screen-words')).toContainText(
    'New: sometimes it asks for the true count. 1 off is fine.',
  );
  await goOn(page, 'Sit down');
  await expect(cash(page)).toBeVisible();
  await robotPlaysOn(page, address, 'Sam');
  await playOut(page, 6);
  await expect(title(page)).toHaveText('You passed');
  await goOn(page, 'Go on');
  await expect(page.locator('.paid')).toHaveText(/^\+\$[\d,.]+$/);
  // There's no level 7 to go on to yet.
  await goOn(page, 'Go on');
  await expect(title(page)).toHaveText(comingAfter(6).title);
  await expect(page.locator('.screen-words')).toContainText('Gus will start to watch you.');
  await screenshot(page, info, 'more-of-reno');
  expect(problems).toEqual([]);
});

test('a game from the test version before the first release opens, and can get to Reno', async ({
  page,
}) => {
  // Somebody in a hand at level 8, who has been past everything that's finished.
  const problems = await openWith(page, BROWSERS['the test version'], '?motion=reduced&finished=6');
  const { name } = storyIn(await saved(page, GAME));
  await press(page, button(page, `Carry on, ${name}`));
  await expect(title(page)).toHaveText(comingAfter(6).title);
  const kept = storyIn(await saved(page, GAME));
  expect([kept.level, kept.step]).toEqual([8, 'table']);
  // Once that level is finished, the hand is still there.
  await page.goto('?motion=reduced&finished=8');
  await press(page, button(page, `Carry on, ${name}`));
  await expect(cards(page).first()).toBeVisible();
  await expect(cash(page)).toBeVisible();
  // And all the lessons so far are in the list.
  await page.goto('?motion=reduced');
  await press(page, button(page, 'Lessons'));
  for (const lesson of LESSONS_HERE)
    await expect(button(page, LESSONS.get(lesson)!.title)).toBeVisible();
  expect(problems).toEqual([]);
});

/** Somebody who has just had their first look at the casino. */
const looked = () => playedTo({}, 6, (player) => player.through.finishPart(0));

test('the rule card in Reno says what has changed, one thing at a time, in every window, and then has two hands', async ({
  page,
}, info) => {
  const problems = await openAt(page, looked(), '?story=6&motion=reduced');
  const pages = rulePages(reno);
  const card = page.locator('.house-rule');
  for (const [at, { rule, why }] of pages.entries()) {
    await expect(card.getByRole('heading')).toHaveText(rule);
    await expect(card.locator('p')).toHaveText(why);
    await expect(page.locator('.screen-title')).toContainText(`${at + 1} of ${pages.length}`);
    await expect(page.locator('.screen-title')).toContainText('A casino in Reno');
    const next = button(page, at === pages.length - 1 ? 'Try a hand' : 'Next');
    await expect(next).toBeFocused();
    if (at === 2) await screenshot(page, info, 'reno-rule-card');
    for (const size of windowsFor(page).toReversed()) {
      await page.setViewportSize(size);
      const fits = await page.evaluate(() => {
        const [card, next] = ['.house-rule', '.screen-next .key'].map((one) =>
          document.querySelector(one)!.getBoundingClientRect(),
        );
        return card!.bottom <= next!.top && card!.right <= innerWidth && next!.height >= 44;
      });
      expect([rule, size.width, fits]).toEqual([rule, size.width, true]);
    }
    await goOn(page, at === pages.length - 1 ? 'Try a hand' : 'Next');
  }

  // A 9 and a hand with an ace, for $25, and neither can be doubled.
  const hand = RULE_HANDS.reno!;
  for (const [at, step] of hand.steps.entries()) {
    await expect(words(page)).toHaveText(step.say);
    const double = button(page, 'Double');
    await expect(double).toHaveAttribute('aria-disabled', 'true');
    await expect(double).toHaveAccessibleDescription(/Here you can only double on 10 or 11\./);
    await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/; bet \$25$/);
    if (at === 0) await screenshot(page, info, 'reno-rule-hand');
    await through(page, hand, at);
  }
  await expect(line(page)).toContainText('A motel behind the bus station.');
  expect(problems).toEqual([]);
});

test('the decks in a lesson are all in sight in every window, with the count beside them', async ({
  page,
}, info) => {
  await open(page, '');
  const look = (name: string, at: number) =>
    page.goto(`?lesson=${name}&at=${at + 1}&motion=reduced`);
  for (const name of LESSONS_HERE) {
    for (const [at, { decks }] of LESSONS.get(name)!.steps.entries()) {
      if (decks === undefined) continue;
      await look(name, at);
      await expect(page.locator('.lesson-deck')).toHaveCount(Math.ceil(decks));
      // It's written once every card has landed.
      await expect(page.locator('.plate-running-count')).toBeVisible();
      for (const size of windowsFor(page).toReversed()) {
        await resizeTo(page, size);
        const wrong = await page.evaluate(() => {
          const box = (one: Element) => one.getBoundingClientRect();
          const panel = box(document.querySelector('.lesson-words')!);
          const all = [...document.querySelectorAll('.lesson-deck, .lesson-decks p')].map(box);
          const count = document.querySelector('.plate-running-count');
          const inside = all.every(
            ({ left, right, top, bottom }) =>
              left >= panel.left &&
              right <= panel.right &&
              top >= panel.top &&
              bottom <= panel.bottom,
          );
          const apart = all.every(({ left }, at) => at === 0 || left >= all[at - 1]!.right - 1);
          return [
            !inside && 'something is cut off',
            !apart && 'two lie on each other',
            all[0]!.width < 25 && 'too small to see',
            !count && 'there’s no count',
          ].filter(Boolean);
        });
        expect([name, at, size.width, ...wrong]).toEqual([name, at, size.width]);
      }
    }
  }
  await look('why-divide', 1);
  await expect(page.locator('.lesson-deck b')).toHaveText(['+2', '+2']);
  await screenshot(page, info, 'decks');
});

test('a wrong true count in a lesson says how to divide, and the right one has to be given', async ({
  page,
}, info) => {
  const problems = await open(page, '?lesson=round-down&at=3&motion=reduced');
  const step = LESSONS.get('round-down')!.steps[2]!;
  if (step.ask !== 'true count') throw new Error('This step asks for something else.');
  // The running count, the count that's rounded the wrong way, and then the right one.
  for (const [answer, says] of [
    [-5, step.wrong],
    [-2, step.wrong],
    [-3, step.then],
  ] as const) {
    if (isPhone(page)) {
      // The strip stays where it was, so it's moved on from there.
      const strip = page.getByRole('slider');
      await expect(strip).toBeVisible();
      const now = Number(await strip.getAttribute('aria-valuenow'));
      const by = button(page, answer > now ? 'Higher' : 'Lower');
      for (let one = 0; one < Math.abs(answer - now); one++) await by.tap();
      await button(page, `That’s it: ${signed(answer)}`).tap();
    } else {
      const box = page.getByRole('textbox');
      await expect(box).toBeFocused();
      await box.fill(String(answer));
      await page.keyboard.press('Enter');
    }
    await expect(words(page)).toHaveText(says);
    if (answer === -2) await screenshot(page, info, 'wrong-true-count');
  }
  // No card has anything to do with it.
  await expect(cards(page).filter({ hasText: /\([+−]?\d\)/ })).toHaveCount(0);
  await expect(button(page, 'Next')).toBeVisible();
  expect(problems).toEqual([]);
});

test('at level 6 the table says how many decks are left with the true count, until it asks for it', async ({
  page,
}, info) => {
  // A hand of the level where dividing matters, and right before it.
  const player = playedTo({}, 6, (one) =>
    one.playUntil(() => {
      const { table, count } = one.sitting?.saved ?? {};
      return one.isAt('bet') && decksLeft(cardsLeft(table!).inShoe) === 1.5 && count!.running > 2;
    }),
  );
  const { table, count } = player.sitting!.saved;
  const left = cardsLeft(table).inShoe;
  const problems = await openAt(page, player, '?story=6&pace=full&motion=reduced');
  const plate = page.locator('.plate-true-count');
  await expect(plate).toHaveText(
    `True count ${signed(trueCount(count.running, left))}${decksText(1.5)} left`,
  );
  await screenshot(page, info, 'decks-left');
  for (const size of windowsFor(page)) {
    await resizeTo(page, size);
    const cutOff = await plate.evaluate(
      (one) => one.scrollWidth > one.clientWidth + 1 || one.scrollHeight > one.clientHeight + 1,
    );
    expect([size.width, cutOff]).toEqual([size.width, false]);
  }

  // When it's asked for, neither is there, and a wrong answer says what it was divided by.
  const asked = playedTo({}, 6, (one) =>
    one.playUntil(() => one.isAt('check') && one.sitting!.view.check!.question === 'true count'),
  );
  const was = asked.sitting!.saved;
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [TRIAL, asked.memory.getItem(GAME)!],
  );
  await page.reload();
  await expect(page.locator('#check-title')).toHaveText('What’s the true count?');
  await expect(plate).toHaveCount(0);
  if (isPhone(page)) await button(page, 'That’s it: 0').tap();
  else {
    await page.getByRole('textbox').fill('0');
    await page.keyboard.press('Enter');
  }
  const verdict = page.locator('.verdict p');
  await expect(verdict).toContainText(
    `and you said 0. The running count is ${signed(was.count.running)}, divided by`,
  );
  await expect(verdict).toContainText('Anything from');
  await expect(page.locator('.again-said')).toHaveText(
    'Each number is the running count after that card.',
  );
  await screenshot(page, info, 'wrong-at-the-table');
  expect(problems).toEqual([]);
});

/** The decks that the page deals for this seed, by the same code. */
const LEVEL_5 = tableFor({ kitchen: 'dollars' }, findLevel(5));
const countsFor = (seed: number) =>
  decksToCount(LEVEL_5, seededRandom(seed)).flatMap(({ counts }) => counts);

/** From the title to the first hand of the test. */
async function toTheTest(page: Page, name: string): Promise<void> {
  await press(page, button(page, /^Begin in Reno/));
  await goOn(page, 'Take the test');
  await page.getByRole('textbox').fill(name);
  await press(page, button(page, 'That’s me'));
}

/** The twelve hands by the chart. */
async function playTheHands(page: Page, wrong = 0): Promise<void> {
  for (const [at, { right }] of HANDS.entries()) {
    await expect(words(page)).toHaveText(SAYS[at]!);
    if (right === 'no insurance') await give(page, 'No insurance');
    else
      await give(
        page,
        at < wrong ? (right === 'hit' ? 'Stand' : 'Hit') : PLAY_NAMES[right as 'hit'],
      );
  }
}

/** And the nine to bet on and to count. `off` is how far off every count is, and `last` comes before the last answer. */
async function countTheHands(
  page: Page,
  seed: number,
  off = 0,
  last: () => Promise<void> = async () => {},
): Promise<void> {
  await expect(words(page)).toContainText('Now I’ll play your hands');
  await give(page, 'Go on');
  for (const [at, count] of countsFor(seed).entries()) {
    const before = at % HANDS_EACH === 0 ? 0 : countsFor(seed)[at - 1]!;
    await expect(words(page)).toContainText(/bet\?$|yours\?$/);
    const { bets } = RUNNING_COUNT_BETS.steps.findLast(({ from }) => before >= from)!;
    await giveBet(page, bets * LEVEL_5.smallestBet, LEVEL_5.smallestBet);
    await expect(words(page)).toHaveText('What’s the count now?');
    await expect(button(page, /^That’s it/)).toBeVisible();
    if (at === countsFor(seed).length - 1) await last();
    await giveCount(page, count + off);
  }
}

test('whoever has no game any more can show what Hot Springs taught them, and begins in Reno', async ({
  page,
}, info) => {
  test.slow();
  const problems = await open(page, '?seed=7&motion=reduced', 12);
  // It's on a line of its own above the others, and nobody gets there by pressing Enter.
  const choices = page.locator('.title-choices button');
  await expect(choices).toHaveCount(4);
  if (!isPhone(page)) await expect(button(page, 'Pull up a chair')).toBeFocused();
  for (const size of windowsFor(page)) {
    await page.setViewportSize(size);
    for (const one of await choices.all()) {
      await expect(one).toBeInViewport({ ratio: 1 });
      expect((await one.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    }
  }
  await screenshot(page, info, 'title-without-a-game');
  await press(page, button(page, /^Begin in Reno/));
  for (const text of RENO_BRINGS) await expect(page.locator('.screen-words')).toContainText(text);
  await screenshot(page, info, 'begin-in-reno');
  await goOn(page, 'To the title');

  await toTheTest(page, 'Quillon');
  await playTheHands(page);
  await countTheHands(page, 7);
  await expect(words(page)).toHaveText('That’s my table you learned at, all right. Pack a bag.');
  await screenshot(page, info, 'passed-for-reno');
  // By then the game is there, so closing the page now takes nothing away.
  expect(await saved(page, GAME)).not.toBeNull();
  const atOnce = storyIn(await saved(page, GAME));
  expect([atOnce.name, atOnce.level, atOnce.step]).toEqual(['Quillon', 6, 'lesson']);
  await give(page, 'On to Reno');
  await expect(line(page)).toContainText('Reno, the second week of April.');
  const begun = storyIn(await saved(page, GAME));
  expect({ ...begun, at: atOnce.at }).toEqual(atOnce);

  // All the lessons of Hot Springs are in the list, and the money is what was said.
  await page.reload();
  await press(page, button(page, 'Lessons'));
  await expect(page.locator('.lessons-of h2')).toHaveCount(6);
  await goOn(page, 'Back to the title');
  await page.goto('?seed=7&motion=reduced&straight');
  await press(page, button(page, 'Carry on, Quillon'));
  const before = page.locator('.screen-words');
  await expect(before).toContainText('You have $200. You need at least $2,000 to sit down.');
  await expect(before).toContainText('Earl lends you the $1,800 that’s missing.');
  await goOn(page, 'Sit down');
  await expect(cash(page)).toHaveText('Cash $2,000');
  expect(problems).toEqual([]);
});

test('whoever doesn’t pass gets no game, only another try with other decks', async ({
  page,
}, info) => {
  test.slow();
  const problems = await open(page, '?seed=7&motion=reduced', 12);
  await toTheTest(page, 'Sam');
  // Three wrong of twelve, so there's no counting.
  await playTheHands(page, 3);
  await expect(words(page)).toContainText('9 out of 12.');
  await give(page, 'Go on');
  await expect(title(page)).toHaveText('Not yet');
  await screenshot(page, info, 'not-yet');
  await goOn(page, 'Try again');
  // This time every count is one off, and he's told the right one each time.
  await playTheHands(page);
  await countTheHands(page, 8, 1);
  await expect(words(page)).toHaveText('Your count was right 0 times out of 9. Reno takes 8.');
  await expect(page.locator('.lesson-score .short')).toHaveText(['Counts 0 of 9']);
  await give(page, 'Go on');
  await goOn(page, 'To the title');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  expect(await saved(page, GAME)).toBeNull();
  expect(problems).toEqual([]);
});

test('a game that’s there is never offered Reno in its place, and one that’s begun during the test stays', async ({
  page,
}) => {
  test.slow();
  const problems = await open(page, '?seed=7&motion=reduced', 12);
  await toTheTest(page, 'Sam');
  await playTheHands(page);
  // Another tab, at the very last moment.
  const other = playedTo({}, 3, (player) => player.playToTable('play'), 9);
  const theirs = other.memory.getItem(GAME)!;
  await countTheHands(page, 7, 0, () =>
    page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [GAME, theirs]),
  );
  await expect(words(page)).toContainText('Pack a bag.');
  await give(page, 'On to Reno');
  await expect(title(page)).toHaveText('There’s a game here already');
  expect(await saved(page, GAME)).toBe(theirs);
  await goOn(page, 'To the title');
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  // With a game there, there's no such button, whatever level it's at.
  await expect(button(page, /^Begin in Reno/)).toHaveCount(0);
  expect(await saved(page, GAME)).toBe(theirs);
  // One that a newer page has saved can't be read, but it's a game.
  const newer = new Memory();
  const later = Array.from({ length: 98 }, () => (game: unknown) => game);
  new SaveSlot(newer, 'game', 'a-newer-page', later).take(other.story);
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [GAME, newer.getItem(GAME)!],
  );
  await page.reload();
  await expect(page.getByText('Your game was saved by a newer version')).toBeVisible();
  await expect(page.locator('.title-choices')).toBeVisible();
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await expect(button(page, /^Begin in Reno/)).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('a game that begins while the title is open takes the button away, and pressing it late does nothing', async ({
  page,
  context,
}) => {
  await open(page, '?motion=reduced');
  await expect(button(page, /^Begin in Reno/)).toBeVisible();
  const theirs = playedTo({}, 2, (player) => player.playTo('table')).memory.getItem(GAME)!;
  // This page hears nothing of it, as one that was asleep wouldn't.
  await page.evaluate(([key, text]) => localStorage.setItem(key!, text!), [GAME, theirs]);
  await press(page, button(page, /^Begin in Reno/));
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  await expect(button(page, /^Begin in Reno/)).toHaveCount(0);
  // And one that hears of it takes the button away by itself.
  await page.evaluate((key) => localStorage.removeItem(key), GAME);
  await page.reload();
  await expect(button(page, /^Begin in Reno/)).toBeVisible();
  const other = await context.newPage();
  await other.goto('?sounds');
  await other.evaluate(([key, text]) => localStorage.setItem(key!, text!), [GAME, theirs]);
  await expect(button(page, 'Carry on, Sam')).toBeVisible();
  await expect(button(page, /^Begin in Reno/)).toHaveCount(0);
  expect(await saved(page, GAME)).toBe(theirs);
});

test('a damaged game can’t be carried on, so Reno is offered then too, and so it is only once it’s finished', async ({
  page,
}) => {
  const memory = new Memory();
  memory.setItem(GAME, 'the-long-count 2 somebody 0l0\n{"level":');
  await openWith(page, { [GAME]: memory.getItem(GAME)! }, '?motion=reduced');
  await expect(page.getByText('Your saved game was damaged')).toBeVisible();
  const reno = button(page, /^Begin in Reno/);
  await expect(reno).toBeVisible();
  // Everything there is to press is in sight, with the note above it.
  for (const size of windowsFor(page)) {
    await page.setViewportSize(size);
    for (const one of await page.locator('.title-choices button').all())
      await expect(one).toBeInViewport({ ratio: 1 });
  }
  await page.goto('?motion=reduced&finished=5');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  await expect(reno).toHaveCount(0);
});

test('without a connection, beginning in Reno says that it didn’t load, and leads back', async ({
  page,
}) => {
  await page.route(/BeginInReno.*\.js/, (route) => route.abort());
  await open(page, '?motion=reduced');
  await press(page, button(page, /^Begin in Reno/));
  await expect(title(page)).toHaveText('This didn’t load');
  await expect(button(page, 'Try again')).toBeVisible();
  await goOn(page, 'To the title');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
});

test('the test for Reno can be left at any moment, and Escape is enough on a desktop', async ({
  page,
}) => {
  await open(page, '?seed=7&motion=reduced');
  await toTheTest(page, 'Sam');
  await expect(words(page)).toHaveText(SAYS[0]!);
  await give(page, 'Stand');
  await expect(words(page)).toHaveText(SAYS[1]!);
  if (isPhone(page)) await press(page, button(page, 'Back to the title'));
  else await page.keyboard.press('Escape');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  expect(await saved(page, GAME)).toBeNull();
});

test('leaving the test and coming back to it deals other decks, so nobody can write the answers down', async ({
  page,
}) => {
  test.slow();
  // Without a seed in the address, as for everybody who plays.
  await open(page, '?motion=reduced', 12);
  const dealt: string[] = [];
  for (const round of [1, 2]) {
    await toTheTest(page, 'Sam');
    await playTheHands(page);
    await expect(words(page)).toContainText('Now I’ll play your hands');
    await give(page, 'Go on');
    await giveBet(page, LEVEL_5.smallestBet, LEVEL_5.smallestBet);
    // The first card of the dealer and two of everybody else, while they're there. Without the suits,
    // or two decks with the same ranks would seem to be others.
    let all = '';
    await expect(async () => {
      const each = await cards(page).allTextContents();
      all = each
        .map((one) => /^(?:Dealer: [^,;]+|Seat.*?: [^,;]+, [^,;]+)/.exec(one)?.[0])
        .join('; ');
      expect(all).toMatch(/Dealer: .*Seat [23]: .*Seat [23]: /);
    }).toPass({ intervals: [50] });
    all = all.replace(/ of \w+/g, '');
    dealt.push(all);
    expect([round, all]).toEqual([round, expect.stringMatching(/Dealer: .*Seat [23]: /)]);
    await press(page, button(page, 'Back to the title'));
    await expect(button(page, 'Pull up a chair')).toBeVisible();
  }
  expect(dealt[1]).not.toBe(dealt[0]);
});

/** The whole test, passed in a browser that has no room for the game. */
async function passUnsaved(page: Page): Promise<void> {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('Full', 'QuotaExceededError');
    };
  });
  await open(page, '?seed=7&motion=reduced', 12);
  await toTheTest(page, 'Sam');
  await playTheHands(page);
  await countTheHands(page, 7);
  await expect(words(page)).toContainText('Pack a bag.');
}

test('a browser that can’t save tells whoever passes, before they go on', async ({ page }) => {
  test.slow();
  await passUnsaved(page);
  await give(page, 'On to Reno');
  await expect(title(page)).toHaveText('You passed');
  await expect(page.locator('.screen-words')).toContainText('This browser isn’t saving your game.');
  await goOn(page, 'On to Reno');
  await expect(line(page)).toContainText('Reno, the second week of April.');
});

test('and whoever goes back to the title instead finds the game there, for as long as the page is open', async ({
  page,
}) => {
  test.slow();
  await passUnsaved(page);
  if (isPhone(page)) await press(page, button(page, 'Back to the title'));
  else await page.keyboard.press('Escape');
  await expect(page.getByText('This browser isn’t saving your game.')).toBeVisible();
  await press(page, button(page, 'Carry on, Sam'));
  await expect(line(page)).toContainText('Reno, the second week of April.');
});
