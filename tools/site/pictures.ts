/**
 * node tools/site/pictures.ts
 *
 * Makes every picture of the game that isn't in the game. In `public/`, the one that turns up when
 * somebody sends the link, which is the title without its buttons, and the icons that can't be drawn
 * as shapes. In `docs/pictures/`, the ones in the README. Run it again when any of that has changed.
 */
import { chromium, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { build, preview } from 'vite';

const SITE = 'reports/pictures-site';
await build({ logLevel: 'warn', build: { outDir: SITE, emptyOutDir: true } });
const server = await preview({ build: { outDir: SITE }, preview: { port: 0 } });
const browser = await chromium.launch();

const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${server.resolvedUrls!.local[0]!}?motion=reduced`);
await page.getByRole('heading', { name: 'The Long Count' }).waitFor();
await page.addStyleTag({
  content: `
    .title-choices, .title-settings, .title-about, .story-mute { display: none !important }
    .title .title-words { padding: 110px 60px 46px }
    .title .title-words h1 { font-size: 132px }
    .title .title-words p { font-size: 31px }
  `,
});
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: 'public/preview.jpg', type: 'jpeg', quality: 84 });

const icon = readFileSync('public/icon.svg', 'utf8');
for (const size of [32, 180]) {
  await page.setViewportSize({ width: size, height: size });
  // A phone rounds the corners itself, and has no use for ones that are round already.
  const drawn = size === 180 ? icon.replace(' rx="13"', '') : icon;
  await page.setContent(`<style>body{margin:0}svg{display:block}</style>${drawn}`);
  await page.screenshot({ path: `public/icon-${size}.png`, omitBackground: true });
}

/** A phone held sideways, or a desktop, with everything still. */
async function picture(name: string, isPhone: boolean, to: (page: Page) => Promise<void>) {
  const context = await browser.newContext({
    viewport: isPhone ? { width: 844, height: 390 } : { width: 1280, height: 800 },
    deviceScaleFactor: isPhone ? 2 : 1.25,
    isMobile: isPhone,
    hasTouch: isPhone,
  });
  const page = await context.newPage();
  await to(page);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(700);
  await page.screenshot({ path: `docs/pictures/${name}.jpg`, type: 'jpeg', quality: 82 });
  await context.close();
}
const address = server.resolvedUrls!.local[0]!;
await picture('title', false, async (page) => {
  await page.goto(`${address}?motion=reduced`);
  await page.getByRole('button', { name: 'Free Play' }).waitFor();
});
await picture('lesson', true, async (page) => {
  await page.goto(`${address}?lesson=card-values&at=2&motion=reduced`);
  await page.locator('.lesson-says').waitFor();
});
await picture('table', true, async (page) => {
  const cards = '10 9 5 6 3 K 4 Q 6';
  await page.goto(
    `${address}?table&town=hot-springs&others=2&pace=full&motion=reduced&checks=never&aids=a,a,g,a,a&shoe=${cards}`,
  );
  await page.getByRole('button', { name: 'Add $25' }).click();
  await page.getByRole('button', { name: 'Deal' }).click();
  await page.locator('.key-stand[aria-disabled="false"]').waitFor();
});
await picture('pit-boss', false, async (page) => {
  const cards = 'K 9 5 8 A 6 3 4 10 6 7 J';
  await page.goto(
    `${address}?table&town=las-vegas&others=4&pace=full&motion=reduced&checks=never&heat=at-the-table&aids=g,a,a,g,o&seed=4&shoe=${cards}`,
  );
  await page.getByRole('button', { name: /^Add \$100/ }).click();
  await page.getByRole('button', { name: 'Deal' }).click();
  await page.locator('.key-stand[aria-disabled="false"]').waitFor();
});
await browser.close();
await server.close();
