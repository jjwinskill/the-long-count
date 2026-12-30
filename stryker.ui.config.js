// npm run break:ui
//
// Breaks the code around the table that has no browser in it: the table's own `Sitting`, the levels
// and Free Play. It gives no verdict, as `npm run prove` does for the core. Somebody reads the list of
// what no test noticed, and writes a test for each one that a player would. See docs/development.md.
//
// UI_PART=2/3 does the second third of the files, so that it can be done in parts.
import { globSync } from 'node:fs';

const [part, parts] = (process.env.UI_PART ?? '1/1').split('/').map(Number);
const files = ['game', 'levels', 'free-play']
  .flatMap((folder) => globSync(`src/ui/${folder}/*.ts`))
  .filter((file) => !file.endsWith('.test.ts'))
  .toSorted();

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: { configFile: 'vitest.ui.config.ts' },
  coverageAnalysis: 'perTest',
  // A text or a table that's only read once would need every test there is, for each word in it.
  ignoreStatic: true,
  mutate: files.filter((_, at) => at % parts === part - 1),
  // A break that hangs a test for longer than this has been noticed.
  timeoutMS: 20_000,
  reporters: ['json', 'clear-text'],
  clearTextReporter: { logTests: false, reportTests: false, reportScoreTable: true },
  jsonReporter: { fileName: `reports/break-ui/${part}-of-${parts}.json` },
  // Some tests hold the page against what the documents say, so those come along.
  ignorePatterns: ['.claude', 'dist', 'reports', 'playwright-report', 'test-results'],
};
