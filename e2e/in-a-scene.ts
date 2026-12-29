import { expect, type Page } from '@playwright/test';

/** What the browser tests that read a scene share. */

export const line = (page: Page) => page.locator('.scene-line');

/** The next line of a scene, answering whatever is asked with the first reply. */
export async function nextLine(page: Page): Promise<void> {
  // Null once the scene is over.
  const now = () => page.evaluate(() => document.querySelector('.scene')?.textContent ?? null);
  const before = await now();
  await expect(async () => {
    // A busy page can take longer to answer than this waits below, and then the last press did
    // count. Another one would skip a line, or wait for a button that isn't coming back.
    if ((await now()) !== before) return;
    const replies = page.locator('.scene-replies button');
    // Without a limit, a click waits for a button that has just gone.
    if ((await replies.count()) > 0) await replies.first().click({ timeout: 1_000 });
    else await page.getByRole('button', { name: /^Next/ }).click({ timeout: 1_000 });
    // A press right after a line has turned up doesn't count, so there may have to be another.
    await expect.poll(now, { intervals: [20], timeout: 400 }).not.toBe(before);
  }).toPass({ intervals: [40], timeout: 25_000 });
}

/** Reads a scene to its end, and says everything that was in it. */
export async function readScene(page: Page): Promise<string> {
  const said: string[] = [];
  for (let lines = 0; lines < 60 && (await line(page).count()) > 0; lines++) {
    said.push(await line(page).innerText());
    await nextLine(page);
  }
  return said.join(' ');
}

/** Everything on the page that's moving, or that would if it were given time. */
export function moving(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    document.getAnimations().flatMap((animation) => {
      const frames = (animation.effect as KeyframeEffect).getKeyframes();
      const moves = frames.some((frame) => 'transform' in frame || 'translate' in frame);
      const { iterations } = animation.effect!.getTiming();
      return moves || iterations === Infinity ? [(animation as CSSAnimation).animationName] : [];
    }),
  );
}
