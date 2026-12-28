import { expect, test, type Page } from '@playwright/test';
import { screenshot } from './screenshot.ts';

/** Five hands with the player split to four, each with several cards. The hardest to fit. */
const HARDEST =
  '?town=las-vegas&discards=104&hands=4s Ah,Qh 7c,8d 8s,Ks 9d,5h 8c&dealer=6c 10h' +
  '&next=3h 8h 8c 3d 2c 5c 9h 4d 2h Ac 5d 3c 10c 7d&bets=25,50,200,125,35' +
  '&plays=hit,stand,stand,split,split,split,hit,hit,stand,stand,hit,hit,hit,stand,double,stand,stand';

/** Opens a table with chosen cards, and collects anything that goes wrong on the page. */
async function open(page: Page, address: string): Promise<string[]> {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.goto(address);
  await expect(page.locator('canvas')).toBeVisible();
  return problems;
}

const onTheTable = (page: Page) => page.getByRole('list', { name: 'On the table' });

/** How different two pictures of the table are, as a share of all their dots. */
async function difference(page: Page, one: Buffer, other: Buffer): Promise<number> {
  return page.evaluate(
    async ([a, b]) => {
      const dots = async (picture: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${picture}`;
        await image.decode();
        const canvas = new OffscreenCanvas(image.width, image.height);
        const pen = canvas.getContext('2d')!;
        pen.drawImage(image, 0, 0);
        return pen.getImageData(0, 0, image.width, image.height).data;
      };
      const [first, second] = await Promise.all([dots(a!), dots(b!)]);
      let different = 0;
      for (let at = 0; at < first.length; at += 4) {
        const change =
          Math.abs(first[at]! - second[at]!) + Math.abs(first[at + 1]! - second[at + 1]!);
        if (change > 40) different += 1;
      }
      return different / (first.length / 4);
    },
    [one.toString('base64'), other.toString('base64')],
  );
}

test('the table deals and plays by itself', async ({ page }) => {
  const problems = await open(page, '?seed=3');
  // A whole round takes a while at casino speed, so this only waits for the first cards.
  await expect(onTheTable(page)).toContainText('Dealer:', { timeout: 25_000 });
  await expect(onTheTable(page).getByRole('listitem')).toHaveCount(6);
  expect(problems).toEqual([]);
});

test('five hands with the player split to four are all on the table', async ({ page }, info) => {
  const problems = await open(page, `${HARDEST}&still`);
  await expect(onTheTable(page).getByRole('listitem')).toHaveText([
    'Dealer: 6 of clubs, 10 of hearts, 7 of diamonds; 23 Bust',
    'Seat 1: 4 of spades, ace of hearts, 3 of hearts; 18 Win; bet +$25',
    'Seat 2: queen of hearts, 7 of clubs; 17 Win; bet +$50',
    'Seat 3, hand 1: 8 of diamonds, 3 of diamonds, 2 of clubs, 5 of clubs; 18 Win; bet +$200',
    'Seat 3, hand 2: 8 of clubs, 9 of hearts; 17 Win; bet +$200',
    'Seat 3, hand 3: 8 of hearts, 4 of diamonds, 2 of hearts, ace of clubs, 5 of diamonds; 20 Win; bet +$200',
    'Seat 3, hand 4: 8 of spades, 3 of clubs, 10 of clubs; 21 Win; bet +$400',
    'Seat 4: king of spades, 9 of diamonds; 19 Win; bet +$125',
    'Seat 5: 5 of hearts, 8 of clubs; 13 Win; bet +$35',
  ]);
  await screenshot(page, info, 'split-to-four');
  expect(problems).toEqual([]);
});

test('the cards that are asked for are really drawn', async ({ page }) => {
  const picture = async (dealer: string) => {
    await open(page, `?hands=,,10d 6s&dealer=${dealer}&still`);
    await expect(onTheTable(page)).toContainText('Seat 3');
    return page.locator('canvas').screenshot();
  };
  const six = await picture('6c 10h');
  const again = await picture('6c 9h');
  const king = await picture('Kd 10h');
  // Another card that shows makes another picture. Another one face down must not.
  expect(await difference(page, six, again)).toBe(0);
  expect(await difference(page, six, king)).toBeGreaterThan(0.001);
});

test('the pile in the discard tray is as high as the cards that were played', async ({ page }) => {
  const heights: number[] = [];
  for (const discards of [52, 104, 208]) {
    await open(page, `?hands=,,10d 6s&decks=6&discards=${discards}&still`);
    await expect(onTheTable(page)).toContainText('Seat 3');
    heights.push(await pileHeight(page));
  }
  const [one, two, four] = heights as [number, number, number];
  // The glass in front adds a few dots to each, so this looks at how much every deck adds.
  const deck = two - one;
  expect(deck).toBeGreaterThan(9);
  expect(Math.abs(four - two - deck * 2)).toBeLessThanOrEqual(2);
});

/** Measures the pile in the picture itself, by the pale edges of its cards. */
async function pileHeight(page: Page): Promise<number> {
  const picture = await page.locator('canvas').screenshot({ scale: 'css' });
  return page.evaluate(async (data) => {
    const image = new Image();
    image.src = `data:image/png;base64,${data}`;
    await image.decode();
    // The middle of the tray, a little to the left of the dealer.
    const phone = image.height < 520;
    const [x, top, bottom] = phone ? [266, 4, 108] : [440, 12, 214];
    const canvas = new OffscreenCanvas(image.width, image.height);
    const pen = canvas.getContext('2d')!;
    pen.drawImage(image, 0, 0);
    const wide = 11;
    let rows = 0;
    for (let y = top; y < bottom; y++) {
      const { data: dots } = pen.getImageData(x - 5, y, wide, 1);
      let pale = 0;
      for (let at = 0; at < dots.length; at += 4) {
        // Paper is bright and hardly colored. The card on top is red, and the glass is dark.
        if (dots[at]! > 95 && dots[at + 1]! > 80 && dots[at]! - dots[at + 1]! < 45) pale += 1;
      }
      if (pale > wide / 2) rows += 1;
    }
    return rows;
  }, picture.toString('base64'));
}

test('reduce motion follows the computer, and a card then fades in without flying', async ({
  page,
}) => {
  // The page gets a clock that this test moves on by hand, so that a slow computer can't miss the
  // moment when the card is in the air.
  await page.clock.install();
  const { width, height } = page.viewportSize()!;
  // The felt between the shoe and the hand. Only a card that flies crosses it.
  const clip = { x: width * 0.42, y: height * 0.27, width: width * 0.26, height: height * 0.17 };
  const flown = async (motion: 'reduce' | 'no-preference') => {
    await page.emulateMedia({ reducedMotion: motion });
    await open(page, '?hands=,,10d 6s&pace=tap');
    // The bet comes first, by itself. The first card then waits for a tap.
    await expect(onTheTable(page)).toContainText('bet $25');
    await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
    const before = await page.screenshot({ clip });
    await page.mouse.click(width / 2, height / 2);
    await page.clock.runFor(100);
    const halfway = await page.screenshot({ clip });
    await page.clock.runFor(2000);
    await expect(onTheTable(page)).toContainText('Seat 3: 10 of diamonds');
    await page.clock.resume();
    return difference(page, before, halfway);
  };
  expect(await flown('no-preference')).toBeGreaterThan(0.05);
  expect(await flown('reduce')).toBe(0);
});

test('turning or resizing the window draws the layout that fits', async ({ page }) => {
  await open(page, `${HARDEST}&areas&still`);
  // On a desktop, the pit boss has a place of his own. A phone has no room for one.
  const pitBoss = page.getByText('The pit boss');
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(pitBoss).toBeHidden();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(pitBoss).toBeVisible();
  await expect(onTheTable(page).getByRole('listitem')).toHaveCount(9);
  const canvas = (await page.locator('canvas').boundingBox())!;
  expect(canvas).toMatchObject({ width: 1440, height: 900 });
});
