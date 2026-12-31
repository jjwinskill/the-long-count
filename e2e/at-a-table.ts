import { expect, type Locator, type Page } from '@playwright/test';
import { fit, layoutFor } from '../src/table/layout.ts';

/** What the browser tests that play at a table share. */

/** How many times faster the clock on the page goes in these tests. Everything on it still happens. */
const FASTER = 5;

/** Opens a table to play at, and collects anything that goes wrong on the page. */
export async function sitDown(page: Page, address: string, faster = FASTER): Promise<string[]> {
  if (faster > 1) await page.addInitScript(hurry, faster);
  const problems = watchForProblems(page);
  // A right answer is only there for a moment, so everything that's said about one is kept.
  await page.addInitScript(() => {
    const verdicts: string[] = [];
    Object.assign(window, { verdicts });
    new MutationObserver(() => {
      const said = document.querySelector('.verdict')?.textContent;
      if (said && said !== verdicts.at(-1)) verdicts.push(said);
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto(address);
  await expect(button(page, 'Deal')).toBeVisible();
  return problems;
}

/** A list that anything that goes wrong on the page is added to. */
export function watchForProblems(page: Page): string[] {
  const problems: string[] = [];
  const add = (problem: string) => {
    // Safari's engine says this when somebody leaves while something is still being fetched ahead of
    // time, and there's nobody left to hear it. Where it matters, the page says it didn't load.
    if (isWebKit(page) && problem.endsWith('Importing a module script failed.')) return;
    problems.push(problem);
  };
  page.on('console', (message) => {
    if (message.type() === 'error') add(message.text());
  });
  page.on('pageerror', ({ message }) => add(message));
  return problems;
}

/** Runs in the page before anything else does. */
export function hurry(faster: number): void {
  const frame = window.requestAnimationFrame.bind(window);
  const wait = window.setTimeout.bind(window);
  window.requestAnimationFrame = (draw) => frame((time) => draw(time * faster));
  const clock = performance.now.bind(performance);
  performance.now = () => clock() * faster;
  // When something was pressed goes by the same clock.
  const pressed = Object.getOwnPropertyDescriptor(Event.prototype, 'timeStamp')!;
  Object.defineProperty(Event.prototype, 'timeStamp', {
    get(this: Event) {
      return (pressed.get!.call(this) as number) * faster;
    },
  });
  Object.assign(window, {
    setTimeout: (then: () => void, time = 0) => wait(then, time / faster),
  });
}

export const isPhone = (page: Page) => page.viewportSize()!.height < 520;
/** The engine behind Safari. Some things work differently there, and can't be asked for otherwise. */
export const isWebKit = (page: Page) => page.context().browser()!.browserType().name() === 'webkit';

/** The key that goes from one button to the next. In Safari on a Mac, Tab alone skips them all. */
export async function tab(page: Page): Promise<void> {
  const skips = isWebKit(page) && process.platform === 'darwin';
  await page.keyboard.press(skips ? 'Alt+Tab' : 'Tab');
}

/** Turns the mouse wheel over something that scrolls. A phone in WebKit has none, so it's moved. */
export async function wheel(page: Page, over: Locator, by: number): Promise<void> {
  if (isWebKit(page) && isPhone(page)) {
    await over.evaluate((one, by) => one.scrollBy(0, by), by);
    return;
  }
  const { x, y, width, height } = (await over.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.wheel(0, by);
}
export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' });
export const onTheTable = (page: Page) => page.getByRole('list', { name: 'On the table' });
export const cards = (page: Page) => onTheTable(page).getByRole('listitem');
/** A finger on the middle of a button, or the mouse where there's no touch screen. */
export async function press(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  await expect(target).not.toHaveAttribute('aria-disabled', 'true');
  if (isPhone(page)) await target.tap();
  else await target.click();
}

/**
 * Changes the window, and waits until the table and all that's around it have been drawn for it.
 * That comes a moment later, and until then everything is still where it was in the last window. A
 * press that comes in between begins on a button and ends beside it, and does nothing.
 */
export async function resizeTo(page: Page, window: { width: number; height: number }) {
  await page.setViewportSize(window);
  await expect(page.locator('canvas').first()).toHaveCSS('width', `${window.width}px`);
  const { scale } = fit(layoutFor(window.width, window.height), window);
  const around = page.locator('.around');
  await expect
    .poll(() => around.evaluate((one) => parseFloat(getComputedStyle(one).fontSize)))
    .toBeCloseTo(16 * scale, 2);
}

/** From here on, writes down everything that a note beside the table says. Gives back what it has. */
export async function listenToNotes(page: Page): Promise<() => Promise<string[]>> {
  const all = await page.evaluateHandle(() => {
    const notes: string[] = [];
    const look = () => {
      const says = document.querySelector('.note')?.textContent;
      if (says && says !== notes.at(-1)) notes.push(says);
    };
    look();
    new MutationObserver(look).observe(document, {
      childList: true,
      subtree: true,
      characterData: true,
    });
    return notes;
  });
  return () => all.jsonValue();
}
