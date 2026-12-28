import { createServer } from 'node:net';
import { defineConfig } from '@playwright/test';

// A free port each time, so that sessions working side by side never test each other's page.
// Playwright's worker processes load this file again and inherit the choice.
process.env.E2E_PORT ??= String(await freePort());
const port = process.env.E2E_PORT;
const site = 'reports/e2e-site';
const address = `http://localhost:${port}/the-long-count/`;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  // A test that passes on the second try has a problem worth seeing.
  retries: 0,
  reporter: 'list',
  // The pipeline's computers draw without a graphics chip, and some are three times slower than
  // others. That mustn't turn a test red, so there's plenty of time for everything.
  timeout: 120_000,
  expect: { timeout: 25_000 },
  use: { baseURL: address, browserName: 'chromium', screenshot: 'only-on-failure' },
  projects: [
    {
      name: 'phone',
      use: {
        viewport: { width: 844, height: 390 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    // The real build, served from the same path as on GitHub Pages. It has a folder of its own, so
    // it can skip Vite's lock and run beside `npm run check`, which is building too.
    command: `npx vite build --outDir ${site} --emptyOutDir --bypass-lock --logLevel warn && npx vite preview --outDir ${site} --port ${port} --strictPort --bypass-lock`,
    env: { BASE_PATH: '/the-long-count/' },
    url: address,
    reuseExistingServer: false,
  },
});

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once('error', reject);
    probe.listen(0, () => {
      const found = probe.address();
      probe.close(() => {
        if (found && typeof found === 'object') resolve(found.port);
        else reject(new Error('No free port was found.'));
      });
    });
  });
}
