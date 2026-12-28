import type { Page, TestInfo } from '@playwright/test';

/** Saves what the player sees to reports/screenshots/, one file for each window size. */
export async function screenshot(page: Page, info: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: `reports/screenshots/${name}-${info.project.name}.png` });
}
