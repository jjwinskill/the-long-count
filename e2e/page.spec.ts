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

test('there is no robots.txt', async ({ request }) => {
  expect((await request.get('robots.txt')).status()).toBe(404);
});
