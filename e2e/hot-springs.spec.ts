import { expect, test, type Page } from '@playwright/test';
import { bestBet } from '../src/counting/bets.ts';
import { bestPlay } from '../src/counting/strategy.ts';
import { findLevel, LEVELS } from '../src/progress/levels.ts';
import { DESKTOP, PHONE } from '../src/table/layout.ts';
import { TALK } from '../src/ui/game/dealer-words.ts';
import { HANDS } from '../src/ui/lessons/skip-test.ts';
import type { Game } from '../src/ui/levels/playthrough.ts';
import { allRules, mainRules, WHATS_NEW } from '../src/ui/levels/rules.ts';
import { RULE_HANDS } from '../src/ui/levels/rule-hands.ts';
import { Player, type Robot } from '../src/ui/levels/testing/robot.ts';
import { meantimeAfter } from '../src/ui/levels/words.ts';
import { button, cards, hurry, isPhone, press, resizeTo, watchForProblems } from './at-a-table.ts';
import { LESSONS, through } from './in-a-lesson.ts';
import { line, moving, nextLine, readScene } from './in-a-scene.ts';
import { screenshot } from './screenshot.ts';

// As in the other tests at a table: what happens matters here, and not how sharp it looks.
test.use({ deviceScaleFactor: 1 });

const GAME = 'the-long-count.game';
const TRIAL = 'the-long-count.trial';
const PHONES = [
  { width: 844, height: 390 },
  { width: 667, height: 375 },
  { width: 568, height: 320 },
];
const DESKTOPS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
];

const title = (page: Page) => page.getByRole('heading', { level: 1 });
const cash = (page: Page) => page.locator('.cash');
const words = (page: Page) => page.locator('.screen-words');
const virgil = (page: Page) => page.locator('.dealer-words');

async function open(page: Page, address: string, faster = 5): Promise<string[]> {
  await page.addInitScript(hurry, faster);
  const problems = watchForProblems(page);
  await page.goto(address);
  return problems;
}

/** Carries on with a game that a robot has played this far. */
async function openAt(
  page: Page,
  player: Player,
  address: string,
  faster?: number,
): Promise<string[]> {
  await page.addInitScript(
    ({ key, saved }) => {
      // Only the first time. After that the page's own saves count.
      if (sessionStorage.getItem('begun')) return;
      sessionStorage.setItem('begun', 'yes');
      localStorage.setItem(key, saved);
    },
    { key: TRIAL, saved: player.memory.getItem(GAME)! },
  );
  return open(page, address, faster);
}

function playedTo(robot: Robot, level: number, until: (player: Player) => void, seed = 5): Player {
  const player = new Player(robot, level, seed);
  until(player);
  return player;
}

/** Presses a button that has just turned up. A press right away doesn't count, on purpose. */
async function goOn(page: Page, name: string | RegExp): Promise<void> {
  await expect(button(page, name)).toBeVisible();
  await page.waitForTimeout(150);
  await press(page, button(page, name));
}

const settings = (page: Page) => page.getByRole('dialog');
const saved = (page: Page, key: string) => page.evaluate((key) => localStorage.getItem(key)!, key);
const storyIn = (text: string) => JSON.parse(text.split('\n')[1]!) as Game;

/** A robot plays on from here in the player's own game, and hands it back shortly before the end. */
async function robotPlaysOn(page: Page, address: string, name: string): Promise<void> {
  const player = new Player({}, 1, 1);
  player.load(await saved(page, GAME));
  // One hand short of enough, so that what's left is to play up to the shuffle.
  player.playUntil(() => player.story.card.hands >= 39 && player.isAt('bet'));
  await page.goto('about:blank');
  await page.goto('?table');
  await page.evaluate(
    ([key, text]) => localStorage.setItem(key!, text!),
    [GAME, player.memory.getItem(GAME)!],
  );
  await page.goto(address);
  await press(page, button(page, `Carry on, ${name}`));
  await expect(cash(page)).toBeVisible();
}

/** Plays every hand from here right, up to the end of the level. */
async function playOut(page: Page, level: number): Promise<void> {
  const { betTable, smallestBet, money } = findLevel(level);
  const chip = money === 'matchsticks' ? /^Add 1 / : 'Add $5';
  for (let moves = 0; moves < 1_000; moves++) {
    // All in one look, because anything can have gone by the time of the next one.
    const { step, text } = await page.evaluate((key) => {
      const has = (what: string) => document.querySelector(what) !== null;
      const step = () => {
        if (has('.leaving')) return 'over';
        if (has('.verdict p')) return 'verdict';
        if (has('.check')) return 'check';
        if (has('.key-hit[aria-disabled="false"]')) return 'play';
        if (has('.key-decline')) return 'insurance';
        return has('.key-chip') ? 'bet' : 'watch';
      };
      return { step: step(), text: localStorage.getItem(key)! };
    }, GAME);
    const { table, count } = storyIn(text).seat?.sitting ?? {};
    const click = (name: string | RegExp) =>
      button(page, name)
        .first()
        .click({ timeout: 1_000 })
        .catch(() => {});
    switch (step) {
      case 'over':
        await goOn(page, 'See how you did');
        return;
      case 'bet': {
        const wanted = level < 5 ? smallestBet : bestBet(table!, 2, count!.running, betTable);
        const bet = table!.seats[2]!.hands[0]?.bet ?? 0;
        if (bet < wanted) await click(chip);
        else await click('Deal');
        break;
      }
      case 'insurance':
        await click('No insurance');
        break;
      case 'play': {
        const names = { hit: 'Hit', stand: 'Stand', double: 'Double', split: 'Split' };
        await click(names[bestPlay(table!, null)]);
        break;
      }
      case 'check':
        await answer(page, count!.running);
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

/** Gives the running count when it's asked for between two hands. */
async function answer(page: Page, count: number): Promise<void> {
  if (!isPhone(page)) await page.getByRole('textbox').fill(String(count));
  else {
    const strip = page.getByRole('slider');
    await strip.focus();
    for (let steps = 0; steps < Math.abs(count); steps++) {
      await page.keyboard.press(count > 0 ? 'ArrowRight' : 'ArrowLeft');
    }
    const text = count > 0 ? `+${count}` : count < 0 ? `−${-count}` : '0';
    await expect(strip)
      .toHaveAttribute('aria-valuetext', text)
      .catch(() => {});
  }
  await button(page, /^That’s it/).click();
}

test('the whole act can be played from the title to what’s next', async ({ page }, info) => {
  test.slow();
  const address = '?seed=1964&pace=full&motion=reduced';
  // Everything on the page still happens, but there's a lot of it.
  const problems = await open(page, address, 12);
  await press(page, button(page, 'Pull up a chair'));
  await page.getByRole('textbox').fill('Quillon');
  await press(page, button(page, 'That’s me'));
  await press(page, button(page, /^Skip/));

  // Somebody who knows the chart is at level 2 a minute later.
  await goOn(page, 'Test me');
  const names = {
    hit: 'Hit',
    stand: 'Stand',
    double: 'Double',
    split: 'Split',
    insure: 'Insure',
    'no insurance': 'No insurance',
  };
  for (const { right, say } of HANDS) {
    await expect(page.locator('.lesson-says')).toHaveText(say);
    await expect(button(page, names[right])).toHaveAttribute('aria-disabled', 'false');
    await page.waitForTimeout(220);
    await button(page, names[right]).click();
  }
  await goOn(page, 'On to level 2');

  const lesson = async (name: string) => {
    const script = LESSONS.get(name)!;
    await expect(title(page)).toHaveText(script.title);
    for (const at of script.steps.keys()) await through(page, script, at);
  };
  const play = async (level: number) => {
    await expect(page.locator('.screen-title')).toContainText(`Level ${level}`);
    await goOn(page, 'Sit down');
    await expect(cash(page)).toBeVisible();
    await robotPlaysOn(page, address, 'Quillon');
    await playOut(page, level);
    await expect(title(page)).toHaveText('You passed');
  };
  /** From the report card to the page about the money, which says what it brought. */
  const paid = async (level: number) => {
    await expect(title(page)).toHaveText(meantimeAfter(level).title);
    await expect(words(page)).toContainText(meantimeAfter(level).lines[0]!);
    await expect(page.locator('.paid')).toHaveText(/^\+\$[\d,.]+$/);
    // After the last one there's no other level to go on to yet.
    await goOn(page, level < 5 ? `On to level ${level + 1}` : 'Go on');
  };

  await press(page, button(page, /^Skip/));
  await lesson('low-cards');
  await lesson('card-values');
  await play(2);
  await goOn(page, 'Go on');

  // The first night out.
  await lesson('two-at-a-time');
  await lesson('a-whole-hand');
  expect(await readScene(page)).toContain('Nobody looks up when you walk in.');
  await expect(title(page)).toHaveText('The house rules');
  for (const at of [...WHATS_NEW.club!, ...mainRules(findLevel(3))].keys()) {
    await expect(page.locator('.screen-title')).toContainText(`${at + 1} of 6`);
    await goOn(page, /^(Next|Try a hand)$/);
  }
  const hand = RULE_HANDS.club!;
  for (const at of hand.steps.keys()) await through(page, hand, at);
  await play(3);
  await expect(page.locator('.outcome')).toContainText('The week after this brings you $');
  await goOn(page, 'Go on');
  await paid(3);

  // A whole deck.
  expect(await readScene(page)).toContain('A week later.');
  await lesson('to-the-shuffle');
  await play(4);
  await goOn(page, 'Go on');
  await paid(4);

  // The last night in town.
  expect(await readScene(page)).toContain('Saturday, March 28th.');
  await lesson('why-bet-more');
  await lesson('how-much');
  await play(5);
  await expect(page.locator('.outcome')).toContainText('Earl has put something by for you: $');
  const before = storyIn(await saved(page, GAME)).cash;
  await goOn(page, 'Go on');
  await expect(line(page)).toContainText('Past two in the morning.');
  // The picture comes up out of the dark.
  await page.waitForTimeout(400);
  await screenshot(page, info, 'last-night');
  const said = await readScene(page);
  expect(said).toContain('Evening, Quillon.');
  expect(said).toContain('After that you lose your place.');
  expect(said).toContain('They left you every dollar.');
  await expect(title(page)).toHaveText('Earl’s coffee can');
  await screenshot(page, info, 'coffee-can');
  const { cash: after, paid: brought } = storyIn(await saved(page, GAME));
  expect(after - before).toBe(brought);
  await paid(5);

  // And that's all there is so far.
  await expect(title(page)).toHaveText('Next stop: Reno');
  await expect(words(page)).toContainText('Reno is still being built.');
  expect(problems).toEqual([]);
});

test('the last line of a scene takes one press, however long the lesson after it takes to come', async ({
  page,
}) => {
  // A busy computer: the page answers nothing for a while. Then a slow line: the lesson isn't there.
  await page.route(/LessonPage.*\.js/, async (route) => {
    await page.waitForFunction(() => 'sceneIsOver' in window);
    await new Promise((resolve) => setTimeout(resolve, 1_500));
    await route.continue();
  });
  await page.addInitScript(() => {
    let wasThere = false;
    new MutationObserver((_, observer) => {
      const isThere = document.querySelector('.scene') !== null;
      if (wasThere && !isThere) {
        observer.disconnect();
        Object.assign(window, { sceneIsOver: true });
        const until = Date.now() + 1_500;
        while (Date.now() < until);
      }
      wasThere = isThere;
    }).observe(document, { childList: true, subtree: true });
  });
  const problems = await open(page, '?story=4&motion=reduced');
  await expect(line(page)).toBeVisible();
  expect(await readScene(page)).toContain('A week later.');
  // And no press has gone on to the lesson.
  const script = LESSONS.get('to-the-shuffle')!;
  await expect(title(page)).toHaveText(script.title);
  await expect(page.locator('.lesson-at')).toHaveText(`1 of ${script.steps.length}`);
  await through(page, script, 0);
  expect(problems).toEqual([]);
});

/** Somebody who has just walked into the club. */
const arrived = () =>
  playedTo({}, 3, (player) => {
    player.through.finishPart(2);
  });

test('the rule card comes on arrival, one rule at a time, with a hand to try, and only once', async ({
  page,
}, info) => {
  const problems = await openAt(page, arrived(), '?story=3&motion=reduced');
  const pages = [...WHATS_NEW.club!, ...mainRules(findLevel(3))];
  const card = page.locator('.house-rule');
  for (const [at, { rule, why }] of pages.entries()) {
    await expect(title(page)).toHaveText('The house rules');
    await expect(page.locator('.screen-title')).toContainText(`${at + 1} of ${pages.length}`);
    await expect(card.getByRole('heading')).toHaveText(rule);
    await expect(card.locator('p')).toHaveText(why);
    const last = at === pages.length - 1;
    const next = button(page, last ? 'Try a hand' : 'Next');
    // Whoever can't see the page hears the rule with the button.
    await expect(next).toBeFocused();
    await expect(next).toHaveAccessibleDescription(new RegExp(`${rule}.*`));
    if (at === 2) {
      await screenshot(page, info, 'rule-card');
      // Closing the page in the middle of it comes back to the same rule.
      await page.reload();
      await expect(card.getByRole('heading')).toHaveText(rule);
      await expect(page.locator('.screen-title')).toContainText('A club in Hot Springs');
    }
    // In every window there's a card with nothing cut off, and a way on.
    for (const size of isPhone(page) ? PHONES.toReversed() : DESKTOPS.toReversed()) {
      await page.setViewportSize(size);
      const fits = await page.evaluate(() => {
        const [card, next] = ['.house-rule', '.screen-next .key'].map((one) =>
          document.querySelector(one)!.getBoundingClientRect(),
        );
        return card!.bottom <= next!.top && card!.right <= innerWidth && next!.height >= 44;
      });
      expect([rule, size.width, fits]).toEqual([rule, size.width, true]);
    }
    await goOn(page, last ? 'Try a hand' : 'Next');
  }

  // At the club's own table, for the smallest bet there, and it's the dealer who asks.
  const hand = RULE_HANDS.club!;
  await expect(title(page)).toHaveText(hand.title);
  await expect(page.locator('.lesson-parts')).toHaveCount(0);
  await expect(page.locator('.teacher')).toHaveAttribute('data-who', 'dealer');
  await expect(cards(page).filter({ hasText: /^Seat 3/ })).toHaveText(/; bet \$5$/);
  await expect(page.locator('.lesson-says')).toHaveText(hand.steps[0]!.say);
  await screenshot(page, info, 'rule-card-hand');
  await through(page, hand, 0);
  await page.reload();
  await expect(page.locator('.lesson-says')).toHaveText(hand.steps[1]!.say);
  await through(page, hand, 1);
  await through(page, hand, 2);
  await expect(page.locator('.screen-title')).toContainText('Level 3');

  // Another try has the lessons again, and then the table.
  await goOn(page, 'Sit down');
  await press(page, button(page, 'Settings'));
  await press(page, button(page, 'Start this level over'));
  await press(page, button(page, 'Yes, start over'));
  for (const name of ['two-at-a-time', 'a-whole-hand']) {
    await expect(title(page)).toHaveText(LESSONS.get(name)!.title);
    await press(page, button(page, 'Skip this lesson'));
  }
  await expect(page.locator('.screen-title')).toContainText('Level 3, try 2');
  expect(problems).toEqual([]);
});

test('the rules are one tap away at every level from there on, and in sight at once', async ({
  page,
}, info) => {
  const problems = await open(page, '');
  for (const level of LEVELS) {
    await page.goto(`?story=${level.level}&straight&seed=1&motion=reduced`);
    await goOn(page, 'Sit down');
    await expect(cash(page)).toBeVisible();
    await press(page, button(page, 'Settings'));
    const rules = settings(page).locator('.house-rules li');
    if (level.money === 'matchsticks') {
      await expect(settings(page)).toBeVisible();
      await expect(rules).toHaveCount(0);
      continue;
    }
    await expect(rules).toHaveText(allRules(level));
    // Without scrolling, on the phones that most people have.
    for (const size of isPhone(page) ? PHONES.slice(0, 2) : DESKTOPS) {
      await page.setViewportSize(size);
      const seen = await settings(page).evaluate((dialog) => {
        const more = dialog.querySelector('.settings-more')?.getBoundingClientRect().top;
        const end = more ?? dialog.getBoundingClientRect().bottom;
        const all = [...dialog.querySelectorAll('.house-rules li')];
        return all.filter((one) => one.getBoundingClientRect().bottom <= end).length;
      });
      expect([level.level, size.width, seen]).toEqual([level.level, size.width, 6]);
    }
    if (level.level === 3) await screenshot(page, info, 'rules-at-the-table');
  }
  expect(problems).toEqual([]);
});

test('Virgil talks while he deals, in a place of his own that covers nothing and stops nobody', async ({
  page,
}, info) => {
  const player = playedTo({}, 4, (one) => one.playTo('table'));
  const problems = await openAt(page, player, '?story=4&pace=full');
  await expect(virgil(page)).toHaveText(`“${TALK[4]!.hello}”`);
  await screenshot(page, info, 'virgil');
  // Hand after hand he says something else, or nothing at all, and the buttons never wait for it.
  const said = new Set<string>();
  for (let hand = 0; hand < 6; hand++) {
    await expect(button(page, 'Add $5')).toHaveAttribute('aria-disabled', 'false');
    await press(page, button(page, 'Add $5'));
    await press(page, button(page, 'Deal'));
    for (let moves = 0; moves < 60; moves++) {
      said.add(
        await virgil(page)
          .innerText({ timeout: 300 })
          .catch(() => ''),
      );
      const now = await page.evaluate(() => {
        const has = (what: string) => document.querySelector(what) !== null;
        if (has('.verdict p')) return 'verdict';
        if (has('.check')) return 'check';
        if (has('.key-stand[aria-disabled="false"]')) return 'play';
        if (has('.key-decline')) return 'insurance';
        return has('.key-chip') ? 'bet' : 'watch';
      });
      if (now === 'bet') break;
      if (now === 'play')
        await button(page, 'Stand')
          .click({ timeout: 1_000 })
          .catch(() => {});
      else if (now === 'insurance') await button(page, 'No insurance').click();
      else if (now === 'check') await answer(page, 0);
      else if (now === 'verdict') {
        await button(page, /^(Next hand|Show them all)$/)
          .click({ timeout: 1_000 })
          .catch(() => {});
      } else await page.waitForTimeout(60);
    }
  }
  const lines = new Set([...TALK[4]!.lines, ...TALK[4]!.shuffling].map((one) => `“${one}”`));
  const his = [...said].filter((one) => one.startsWith('“') && !one.includes(TALK[4]!.hello));
  expect(his.length).toBeGreaterThan(1);
  expect(his.filter((one) => !lines.has(one))).toEqual([]);
  // What he says is for screen readers too, and nothing there can be pressed.
  await expect(page.locator('.pit button, .pit a')).toHaveCount(0);
  expect(problems).toEqual([]);
});

test('everything that Virgil ever says fits beside the table, in every window', async ({
  page,
}) => {
  const player = playedTo({}, 5, (one) => one.playTo('table'));
  await openAt(page, player, '?story=5&pace=full&motion=reduced');
  await expect(virgil(page)).toBeVisible();
  // Letters aren't equally wide on every kind of computer, so everything has to fit with some to spare.
  await page.addStyleTag({ content: '.pit-words { letter-spacing: 0.02em !important }' });
  const everything = Object.values(TALK).flatMap((talk) => [
    talk!.hello,
    talk!.again,
    ...talk!.lines,
    ...talk!.shuffling,
  ]);
  const layout = isPhone(page) ? PHONE : DESKTOP;
  const windows = isPhone(page)
    ? [{ width: 932, height: 430 }, ...PHONES, { width: 844, height: 340 }]
    : DESKTOPS;
  for (const size of windows) {
    await page.setViewportSize(size);
    await expect(page.locator('canvas').first()).toHaveCSS('width', `${size.width}px`);
    await page.waitForTimeout(200);
    const cutOff = await virgil(page).evaluate((place, texts) => {
      const text = place.querySelector('span, b')!;
      const before = text.textContent;
      const wrong = texts.filter((one) => {
        text.textContent = `“${one}”`;
        return (
          place.scrollHeight > place.clientHeight + 1 || place.scrollWidth > place.clientWidth + 1
        );
      });
      text.textContent = before;
      return wrong;
    }, everything);
    expect([size.width, size.height, ...cutOff]).toEqual([size.width, size.height]);

    // Nothing to press or to read is under it, and neither is any place where a card can lie.
    const box = (await page.locator('.pit').boundingBox())!;
    const under = await page.locator('.key, .plate, .cash, .news, .level-name').evaluateAll(
      (all, { x, y, width, height }) =>
        all
          .filter((one) => {
            const { left, top, right, bottom } = one.getBoundingClientRect();
            return left < x + width && right > x && top < y + height && bottom > y;
          })
          .map((one) => one.textContent),
      box,
    );
    expect([size.width, ...under]).toEqual([size.width]);
    const scale = Math.min(size.width / layout.width, size.height / layout.height);
    const left = (size.width - layout.width * scale) / 2;
    const [free] = layout.keptFree.notes;
    expect(box.x).toBeGreaterThanOrEqual(left + free!.x * scale - 1);
    expect(box.x + box.width).toBeLessThanOrEqual(left + (free!.x + free!.w) * scale + 1);
    expect(box.y).toBeGreaterThanOrEqual(free!.y * scale - 1);
  }
});

const AT_THE_TABLE = { 3: 'club', 6: 'reno', 9: 'strip' } as const;
for (const [number, place] of Object.entries(AT_THE_TABLE)) {
  test(`going broke at level ${number} is a word with Earl, and then the same table again`, async ({
    page,
  }, info) => {
    const level = findLevel(Number(number));
    const stake = `$${((40 * level.smallestBet) / 100).toLocaleString('en-US')}`;
    const broke = playedTo({ allIn: true }, level.level, (one) => one.playToTable('broke'), 41);
    const { sitting } = broke.story.seat!;
    const [count, shoe] = [sitting.count, sitting.table.shoe.slice(sitting.table.next)];
    const problems = await openAt(page, broke, `?story=${number}&pace=full&motion=reduced`);
    await expect(line(page)).toBeVisible();
    await expect(page.locator('.scene-picture')).toBeVisible();
    await screenshot(page, info, `broke-${place}`);
    // It has the whole window, and nothing of the table can be reached behind it.
    await expect(page.locator('.game')).toHaveAttribute('inert', '');
    await expect(page.getByRole('main')).toHaveCount(1);
    if (!isPhone(page)) {
      await page.keyboard.press('m');
      await expect(settings(page)).toHaveCount(0);
    }
    await nextLine(page);
    await nextLine(page);
    const here = (await line(page).textContent())!;

    // Closing the page in the middle of it changes nothing.
    await page.reload();
    await expect(line(page)).toHaveText(here);
    const rest = await readScene(page);
    expect(rest).toContain(stake);
    await expect(cash(page)).toHaveText(`Cash ${stake}`);
    await expect(page.locator('.news')).toHaveText(
      `Earl lent you ${stake}. You owe him ${stake}, and your grades stay as they are.`,
    );
    const after = storyIn(await saved(page, TRIAL)).seat!.sitting;
    expect(after.count).toEqual(count);
    expect(after.table.shoe.slice(after.table.next)).toEqual(shoe);
    await screenshot(page, info, `after-broke-${place}`);

    // And it's played on. By the next hand it's no news any more.
    await press(page, page.getByRole('button', { name: /^Add / }).first());
    await press(page, button(page, 'Deal'));
    await expect(page.locator('.news')).toHaveCount(0);
    await expect(cards(page)).not.toHaveCount(0);
    expect(problems).toEqual([]);
  });
}

test('with reduce motion on, nothing moves in a word with Earl', async ({ page }) => {
  const broke = playedTo({ allIn: true }, 3, (one) => one.playToTable('broke'), 41);
  const start = broke.memory.getItem(GAME)!;
  await openAt(page, broke, '?story=3&pace=full&motion=full');
  await expect(line(page)).toBeVisible();
  // Otherwise there'd be nothing to hold still.
  expect((await moving(page)).length).toBeGreaterThan(0);
  await page.evaluate(([key, game]) => localStorage.setItem(key!, game!), [TRIAL, start]);
  await page.goto('?story=3&pace=full&motion=reduced');
  await expect(line(page)).toBeVisible();
  expect(await moving(page)).toEqual([]);
});

test('going broke again is over in a moment, and can be skipped', async ({ page }) => {
  let times = 0;
  // The second time in the same try.
  const again = playedTo(
    { allIn: true },
    3,
    (one) =>
      one.playUntil(() => {
        if (one.isAt('broke')) times += 1;
        return times === 2;
      }),
    41,
  );
  const lent = again.story.lent;
  expect(lent).toBe(200_00);
  await openAt(page, again, '?story=3&pace=full&motion=reduced');
  await expect(line(page)).toContainText('Again? My coat’s getting lighter. $200, so that’s $400.');
  await nextLine(page);
  await expect(line(page)).toContainText('Same chair, same count.');
  await press(page, button(page, /^Skip/));
  await expect(cash(page)).toHaveText('Cash $200');
  // Whoever skips it is told all the same.
  await expect(page.locator('.news')).toContainText('You owe him $400');
});

test('presses that were meant for a word with Earl never bet the money he lent, however slow they are', async ({
  page,
}) => {
  test.slow();
  // The third time is one line, so it's over with one press.
  const broke = playedTo({ allIn: true }, 5, (one) => one.playToTable('broke'), 41);
  broke.playToTable('broke');
  broke.playToTable('broke');
  // At its real speed, because it's about how quick the presses are.
  await openAt(page, broke, '?story=5&pace=full&motion=reduced', 1);
  const next = page.getByRole('button', { name: /^Next/ });
  const yours = cards(page).filter({ hasText: /^Seat 3/ });
  const start = await saved(page, TRIAL);
  /** All that some screen readers send. Whatever has the focus gets it. */
  const onlyClick = () =>
    page.evaluate(() => (document.activeElement as HTMLElement | null)?.click());
  for (const [every, clicks] of [
    [150, false],
    [550, false],
    [550, true],
  ] as const) {
    await page.evaluate(([key, game]) => localStorage.setItem(key!, game!), [TRIAL, start]);
    await page.reload();
    const { x, y, width, height } = (await next.boundingBox())!;
    // Longer than it takes for a line to count as read.
    await page.waitForTimeout(500);
    for (let presses = 0; presses < 5; presses++) {
      if (clicks) await onlyClick();
      else if (isPhone(page)) await page.touchscreen.tap(x + width / 2, y + height / 2);
      else await page.keyboard.press('Space');
      await page.waitForTimeout(every);
    }
    const how = `one every ${every} ms${clicks ? ', only clicks' : ''}`;
    await expect(cash(page), how).toHaveText('Cash $200');
    await expect(yours, how).toHaveCount(0);
    expect(storyIn(await saved(page, TRIAL)).card, how).toEqual(broke.story.card);
  }
  // Anything else is meant, and works right away.
  await page.evaluate(([key, game]) => localStorage.setItem(key!, game!), [TRIAL, start]);
  await page.reload();
  await expect(next).toBeVisible();
  await page.waitForTimeout(500);
  await press(page, next);
  if (isPhone(page)) await button(page, /^Same bet/).tap();
  else await page.keyboard.press('1');
  await expect(yours).toHaveText(isPhone(page) ? /bet \$200$/ : 'Seat 3: bet $5');
});

test('going broke right after a shuffle, the count is back to zero, and Earl says so', async ({
  page,
}) => {
  const broke = playedTo({ allIn: true }, 4, (one) => one.playToTable('broke'), 12);
  expect(broke.sitting!.isFreshDeck).toBe(true);
  const problems = await openAt(page, broke, '?story=4&pace=full&motion=reduced');
  await expect(line(page)).toBeVisible();
  const said = await readScene(page);
  expect(said).toContain('Virgil’s just shuffled, so the count’s back to zero.');
  expect(said).not.toContain('hasn’t moved');
  await expect(cash(page)).toHaveText('Cash $200');
  expect(problems).toEqual([]);
});

test('turning the phone upright in a word with Earl holds it, and nothing behind it moves', async ({
  page,
}) => {
  const broke = playedTo({ allIn: true }, 3, (one) => one.playToTable('broke'), 41);
  await page.setViewportSize({ width: 844, height: 390 });
  await openAt(page, broke, '?story=3&pace=full&motion=reduced');
  await expect(line(page)).toBeVisible();
  const here = (await line(page).textContent())!;
  // The scene has a cover of its own, and it's always there. So this can only be counted once the
  // table behind it knows about the turn too, because that's where a second one would come from.
  await resizeTo(page, { width: 390, height: 844 });
  await expect(page.getByText('Turn your phone sideways')).toHaveCount(1);
  await expect(page.getByText('Turn your phone sideways')).toBeVisible();
  // Any sooner after the line has turned up, a press wouldn't count anyway.
  await page.waitForTimeout(300);
  await page.keyboard.press('Enter');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(line(page)).toHaveText(here);
});
