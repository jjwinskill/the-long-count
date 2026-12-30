import { expect, test } from '@playwright/test';
import { screenshot } from './screenshot.ts';

test('the page opens with the name of the game and no errors', async ({ page }, info) => {
  const problems: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') problems.push(message.text());
  });
  page.on('pageerror', (error) => problems.push(error.message));
  page.on('response', (response) => {
    if (!response.ok()) problems.push(`${response.status()} ${response.url()}`);
  });

  await page.goto('');
  await expect(page.getByRole('heading', { name: 'The Long Count' })).toBeVisible();
  await screenshot(page, info, 'page');
  expect(problems).toEqual([]);
});

test('the page fits its window without scrolling', async ({ page }) => {
  await page.goto('');
  await expect(page.getByRole('main')).toBeInViewport({ ratio: 1 });
  const overflow = await page.evaluate(() => {
    const { scrollWidth, scrollHeight, clientWidth, clientHeight } = document.documentElement;
    return { sideways: scrollWidth - clientWidth, down: scrollHeight - clientHeight };
  });
  expect(overflow).toEqual({ sideways: 0, down: 0 });
});

test('the page asks search engines not to list it', async ({ page }) => {
  await page.goto('');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /\bnoindex\b/);
});

test('the link has a picture of its own when somebody sends it, and the tab has one too', async ({
  page,
  request,
}) => {
  await page.goto('');
  const says = (property: string) =>
    page.locator(`meta[property="og:${property}"]`).getAttribute('content');
  expect(await says('title')).toBe('The Long Count');
  // A whole address, because whoever shows the preview isn't on the page.
  const picture = new URL((await says('image'))!);
  expect(picture.protocol).toBe('https:');
  expect(picture.pathname).toBe(`${new URL(page.url()).pathname}preview.jpg`);
  expect((await says('url'))!).toBe(new URL('.', picture).href);
  const sizeOf = (address: string) =>
    page.evaluate(async (address) => {
      const image = new Image();
      image.src = address;
      await image.decode();
      return [image.naturalWidth, image.naturalHeight].map(String);
    }, address);
  expect(await sizeOf('preview.jpg')).toEqual([
    await says('image:width'),
    await says('image:height'),
  ]);
  for (const icon of await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').all()) {
    const address = await icon.evaluate((one) => (one as HTMLLinkElement).href);
    expect((await request.get(address)).headers()['content-type']).toMatch(/^image\//);
    expect(await sizeOf(address)).not.toContain('0');
  }
});

test('there is no robots.txt', async ({ request }) => {
  expect((await request.get('robots.txt')).status()).toBe(404);
});
