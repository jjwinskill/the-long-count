import { expect, test } from '@playwright/test';
import { gzipSync } from 'node:zlib';
import { button } from './at-a-table.ts';

/**
 * The first screen has to be there within three seconds on a mid-range phone with a slow connection.
 * How long that takes on the computer that runs this says more about the computer, so what's weighed
 * here is what the time goes by: how much there is to fetch, and how often the phone has to ask.
 *
 * `docs/development.md` has the times that this came to on a simulated phone: 1.6 megabits a second,
 * 150 milliseconds there and back, and a processor four times slower than a Mac's.
 */
test('the title needs little enough for a slow phone, and asks for all of it at once', async ({
  page,
  request,
}) => {
  const asked: string[] = [];
  let isThere = false;
  page.on('request', (one) => {
    if (!isThere && new URL(one.url()).protocol.startsWith('http')) asked.push(one.url());
  });
  await page.goto('');
  await expect(button(page, 'Pull up a chair')).toBeVisible();
  isThere = true;

  const files = [...new Set(asked)];
  // Naming one in the page and then asking for it another way fetches it twice.
  expect(asked.filter((address, at) => asked.indexOf(address) !== at)).toEqual([]);
  // The sounds are fetched once the title is there, and nothing waits for them.
  const needed = files.filter((address) => !address.endsWith('.mp3'));
  let weight = 0;
  for (const address of needed) {
    const body = await (await request.get(address)).body();
    // As the pages are sent. A typeface is packed already.
    weight += address.endsWith('.woff2') ? body.length : gzipSync(body).length;
  }
  expect(Math.round(weight / 1024)).toBeLessThan(280);
  expect(files.length).toBeGreaterThan(20);

  // Whatever isn't named in the page itself takes another trip there and back to find out about.
  const html = await (await request.get('')).text();
  const names = (address: string) => html.includes(address.split('/assets/')[1] ?? address);
  const code = needed.filter((address) => /\.(js|css)$/.test(address));
  expect(code.length).toBeGreaterThan(20);
  expect(code.filter((address) => !names(address))).toEqual([]);
});

test('the pages that aren’t the game don’t fetch it', async ({ page }) => {
  const asked: string[] = [];
  page.on('request', (request) => asked.push(request.url()));
  // Every one that `src/main.tsx` knows.
  for (const other of ['scene', 'lesson', 'sounds', 'about', 'table', 'hands']) {
    asked.length = 0;
    await page.goto(`?${other}`);
    await expect(page.locator('#root > *').first()).toBeAttached();
    await page.waitForLoadState('networkidle');
    expect([other, asked.filter((address) => address.includes('/LevelsPage'))]).toEqual([
      other,
      [],
    ]);
  }
});
