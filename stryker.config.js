// `npm run prove` runs this and says where the reports go.
const reports = process.env.PROVE_DIR ?? 'reports/prove';

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: { configFile: 'vitest.prove.config.ts' },
  coverageAnalysis: 'perTest',
  // Keep going after the first failure, so the report names every test that caught a break.
  disableBail: true,
  // Code with no tests at all is reported as unnoticed breaks, not as a crash.
  allowEmpty: true,
  reporters: ['json', 'html'],
  jsonReporter: { fileName: `${reports}/mutation.json` },
  htmlReporter: { fileName: `${reports}/mutation.html` },
  ignorePatterns: ['.claude', 'dist', 'reports', 'docs', 'playwright-report', 'test-results'],
};
