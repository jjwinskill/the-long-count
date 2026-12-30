import { createServer } from 'node:net';
import { defineConfig, type Project } from '@playwright/test';

// A free port each time, so that sessions working side by side never test each other's page.
// Playwright's worker processes load this file again and inherit the choice.
process.env.E2E_PORT ??= String(await freePort());
const port = process.env.E2E_PORT;
// Two runs at once need a folder each, or one empties what the other is serving.
const site = process.env.E2E_SITE ?? 'reports/e2e-site';
// Where the released game is served from. The test version on GitHub Pages is one folder higher, so
// anything that only works in one place fails here.
const base = '/skill/the-long-count/';
const address = `http://localhost:${port}${base}`;

export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  fullyParallel: true,
  forbidOnly: true,
  // A test that passes on the second try has a problem worth seeing.
  retries: 0,
  reporter: 'list',
  // The pipeline's computers draw without a graphics chip, and some are three times slower than
  // others. That mustn't turn a test red, so there's plenty of time for everything: the longest took
  // 96 seconds there on December 30, 2026, and the whole act, which has three times as long, 225.
  timeout: 240_000,
  expect: { timeout: 25_000 },
  use: { baseURL: address, screenshot: 'only-on-failure' },
  projects: [
    ...windows('', 'chromium'),
    // The engine behind Safari, and behind every browser on an iPhone.
    ...windows('-webkit', 'webkit'),
  ],
  webServer: {
    // The real build, served from the same path as the release. It has a folder of its own, so
    // it can skip Vite's lock and run beside `npm run check`, which is building too.
    command: `npx vite build --outDir ${site} --emptyOutDir --bypass-lock --logLevel warn && npx vite preview --outDir ${site} --port ${port} --strictPort --bypass-lock`,
    env: { BASE_PATH: base },
    url: address,
    reuseExistingServer: false,
  },
});

/** The two layouts there are, in one browser. */
function windows(suffix: string, browserName: 'chromium' | 'webkit'): Project[] {
  return [
    {
      name: `phone${suffix}`,
      use: {
        browserName,
        viewport: { width: 844, height: 390 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    },
    { name: `desktop${suffix}`, use: { browserName, viewport: { width: 1440, height: 900 } } },
  ];
}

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
