/**
 * npm run e2e:join -- <folder>
 *
 * In the pipeline the browser tests run in parts, side by side, each on a computer of its own. This
 * puts their reports together and compares them with the list of all the tests there are. It fails if
 * a test failed, if no part ran it, or if a part is missing.
 */
import { execFile } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import { problemsIn, testsIn, type Report } from './join.ts';

const run = promisify(execFile);
const folder = process.argv[2] ?? 'reports/e2e-parts';
const files = readdirSync(folder)
  .filter((file) => file.endsWith('.json'))
  .toSorted();
const parts = files.map((file) => JSON.parse(readFileSync(`${folder}/${file}`, 'utf8')) as Report);
const { stdout } = await run(
  process.execPath,
  ['node_modules/@playwright/test/cli.js', 'test', '--list', '--reporter=json'],
  { maxBuffer: Infinity },
);
const all = JSON.parse(stdout) as Report;
const problems = problemsIn(all, parts);

for (const [at, part] of parts.entries()) {
  console.log(`${files[at]!}: ${testsIn(part).length} tests`);
}
if (problems.length > 0) {
  console.log('Together, the parts are not all of the browser tests, or not all of them passed:');
  for (const problem of problems) console.log(`  ${problem}`);
  process.exitCode = 1;
} else {
  console.log(`All ${testsIn(all).length} browser tests ran in ${parts.length} parts, and passed.`);
}
