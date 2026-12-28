/**
 * npm run check:break-log
 *
 * Core tests are proved by `npm run prove`. Every other test, in the browser or not, has to have
 * been broken by hand, and this fails if one has no entry in docs/break-log.md.
 */
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import { isCore } from '../folders.ts';
import { isTest } from '../prove/scope.ts';
import { headingFor, missingEntries, type Test } from './missing.ts';

const run = promisify(execFile);

const [unit, browser] = await Promise.all([unitTests(), browserTests()]);
// Whatever the proof doesn't judge has to be in the log.
const proved = (file: string) => isCore(file) && isTest(file);
const tests = [...unit.filter(({ file }) => !proved(file)), ...browser];
const missing = missingEntries(tests, readFileSync('docs/break-log.md', 'utf8'));

if (missing.length > 0) {
  console.log('These tests have no finished entry in docs/break-log.md:');
  for (const test of missing) console.log(`  ### ${headingFor(test)}`);
  console.log('Break what each one covers, watch it fail, and write down what you saw.');
  process.exitCode = 1;
} else {
  console.log(`All ${tests.length} tests outside the core are in the break log.`);
}

async function unitTests(): Promise<Test[]> {
  const { stdout } = await run(
    process.execPath,
    ['node_modules/vitest/vitest.mjs', 'list', '--json'],
    { maxBuffer: Infinity },
  );
  return (JSON.parse(stdout) as Test[]).map(({ file, name }) => ({ file: fromRoot(file), name }));
}

interface Suite {
  title: string;
  file: string;
  specs: { title: string }[];
  suites?: Suite[];
}

async function browserTests(): Promise<Test[]> {
  const { stdout } = await run(
    process.execPath,
    ['node_modules/@playwright/test/cli.js', 'test', '--list', '--reporter=json'],
    { maxBuffer: Infinity },
  );
  const { config, suites } = JSON.parse(stdout) as { config: { rootDir: string }; suites: Suite[] };
  const found = new Map<string, Test>();
  const collect = (suite: Suite, groups: string[]) => {
    for (const { title } of suite.specs) {
      const test = {
        file: fromRoot(path.resolve(config.rootDir, suite.file)),
        name: [...groups, title].join(' > '),
      };
      // The same test in both window sizes needs one entry.
      found.set(headingFor(test), test);
    }
    for (const inner of suite.suites ?? []) collect(inner, [...groups, inner.title]);
  };
  for (const file of suites) collect(file, []);
  return [...found.values()];
}

function fromRoot(file: string): string {
  return path.relative(process.cwd(), file).split(path.sep).join('/');
}
