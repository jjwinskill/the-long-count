/**
 * node tools/site/pictures.ts
 *
 * Makes the picture that turns up when somebody sends the link, and the icons that can't be drawn as
 * shapes, and puts them in `public/`. The picture is the title itself, without its buttons. Run it
 * again when the title or `public/icon.svg` changes.
 */
import { chromium } from '@playwright/test';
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
await browser.close();
await server.close();
