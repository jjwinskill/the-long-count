/**
 * npm run prove                  proves the tests for core code that changed since main
 * npm run prove:all              proves every core test
 * npm run prove -- --part 2/5    does the second fifth of the work, and gives no verdict
 * npm run prove -- --join        puts the parts together, and gives the verdict
 *
 * Stryker breaks the code in many small ways and runs the tests against each break. This fails if
 * any test on trial caught none of them, and names it. Why it works this way: docs/adr/0003 and 0004.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { CORE } from '../folders.ts';
import {
  clearPart,
  findParts,
  finishPart,
  folderOf,
  readPart,
  whatsMissing,
  wholeOf,
} from './parts.ts';
import {
  changedOnly,
  changesTheProof,
  deal,
  everything,
  ImportMap,
  weightsIn,
  widen,
  type Scope,
} from './scope.ts';
import {
  countBreaks,
  missedBreaks,
  sameNames,
  Tally,
  type Report,
  type Test,
  type TestRecord,
} from './verdict.ts';
import type { Sighting } from './witness.ts';

const run = promisify(execFile);
const root = process.cwd();
const reports = path.join('reports', 'prove');
const parts = path.join(reports, 'parts');
const { values: options } = parseArgs({
  options: {
    all: { type: 'boolean', default: false },
    base: { type: 'string' },
    part: { type: 'string' },
    join: { type: 'boolean', default: false },
  },
});

process.exitCode = await prove();

async function prove(): Promise<number> {
  const files = globSync(CORE.map((folder) => `${folder}/**/*.ts`))
    .map(slashes)
    .sort();
  const imports = new ImportMap(root);
  const scope = chooseScope(files, imports);
  if (options.part !== undefined) return provePart(options.part, scope, files, imports);

  const nothing = scope.onTrial.length === 0 && scope.toBreak.length === 0;
  if (options.join) {
    const missing = whatsMissing(findParts(parts), wholeOf(scope, files));
    if (missing.length > 0) {
      for (const line of missing) say(line);
      say("\nNOT PROVED: these parts aren't the whole proof.");
      return 1;
    }
  } else rmSync(reports, { recursive: true, force: true });
  if (nothing) {
    say('No core code or core tests changed, so there is nothing to prove.');
    say('To prove everything anyway: npm run prove:all');
    return 0;
  }
  say(`Breaking: ${scope.toBreak.join(', ') || 'nothing'}`);
  say(`On trial: ${scope.onTrial.join(', ') || 'no tests'}\n`);

  if (options.join) {
    const results = findParts(parts).map(({ number }) => readResult(folderOf(parts, number)));
    return judge(await listTests(scope.onTrial), results, scope, imports);
  }
  // Vitest's list and Stryker's run don't depend on each other.
  const folder = path.join(reports, '1');
  const [tests, first] = await Promise.all([listTests(scope.onTrial), breakAndTest(scope, folder)]);
  return judge(tests, [first], scope, imports);
}

/** Breaks one share of the code and keeps what came of it. Only all the shares together say anything. */
async function provePart(
  text: string,
  scope: Scope,
  files: string[],
  imports: ImportMap,
): Promise<number> {
  const { number, of } = readPart(text);
  const broke = deal(scope.toBreak, of, weightsIn(root, files, imports))[number - 1]!;
  say(`Part ${number} of ${of}. Breaking: ${broke.join(', ') || 'nothing'}`);
  const folder = clearPart(parts, number);
  await breakAndTest({ ...scope, toBreak: broke }, folder);
  finishPart(parts, { number, of, whole: wholeOf(scope, files), broke });
  say('Done. The verdict comes when all the parts are together: npm run prove -- --join');
  return 0;
}

/** Adds up what every test caught, and looks further for those that have caught nothing yet. */
async function judge(
  tests: Test[],
  results: readonly (Result | undefined)[],
  scope: Scope,
  imports: ImportMap,
): Promise<number> {
  const tally = new Tally(tests);
  const missed: string[] = [];
  let breaks = 0;
  const include = (result: Result | undefined) => {
    if (!result) return;
    tally.add(result.report, result.sightings);
    missed.push(...missedBreaks(result.report));
    breaks += countBreaks(result.report);
  };
  results.forEach(include);

  if (tally.hollow.length > 0) {
    // Before naming a test, give it breaks in everything it can reach, not only what it imports.
    const suspects = [...new Set(tally.hollow.map(({ file }) => file))];
    const wider = widen(suspects, new Set(scope.toBreak), imports);
    if (wider.toBreak.length > 0) {
      say(`Some tests caught nothing yet. Also breaking: ${wider.toBreak.join(', ')}\n`);
      include(await breakAndTest(wider, path.join(reports, 'wider'), true));
    }
  }

  printRecords(tally.records);
  say(`\n${breaks} breaks made. ${missed.length} went unnoticed by every test.`);
  if (missed.length > 0) {
    say('That is allowed, but each is a change to the game that no test would notice:');
    for (const line of missed.slice(0, 15)) say(`  ${line}`);
    if (missed.length > 15) say(`  and ${missed.length - 15} more in ${reports}/`);
  }
  return verdict(tests, tally);
}

function verdict(tests: Test[], tally: Tally): number {
  const repeated = sameNames(tests);
  const { hollow } = tally;
  if (tests.length === 0) {
    say('\nNo tests were on trial, so nothing was proved.');
    return 0;
  }
  if (repeated.length === 0 && hollow.length === 0) {
    say(`\nPROVED: all ${tests.length} tests on trial caught at least one break.`);
    return 0;
  }
  say('\nNOT PROVED');
  for (const { file, name } of repeated) {
    say(`  Two tests in ${file} are both named "${name}". Rename one, so each can be judged.`);
  }
  for (const { file, name, crashed } of hollow) {
    const why =
      crashed > 0 ? `only crashed (${crashed} times), and no check of its own failed` : '';
    say(`  This test caught no break: "${name}" in ${file}${why && `. It ${why}`}`);
  }
  say('\nA test that catches no break gets deleted or rewritten (docs/adr/0003).');
  return 1;
}

function chooseScope(files: string[], imports: ImportMap): Scope {
  if (options.all) return everything(files);
  const changed = changedFiles();
  if ([...changed].some(changesTheProof)) {
    say('The proof itself changed, so everything is proved again.');
    return everything(files);
  }
  return changedOnly(files, changed, imports);
}

/** Files that differ from where this branch left main, including ones not committed yet. */
function changedFiles(): Set<string> {
  const git = (...args: string[]) =>
    execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean);
  const base = options.base ?? (gitKnows('origin/main') ? 'origin/main' : 'main');
  const [fork = base] = git('merge-base', base, 'HEAD');
  return new Set([
    ...git('diff', '--name-only', '--no-renames', '--relative', fork),
    ...git('ls-files', '--others', '--exclude-standard'),
  ]);
}

function gitKnows(ref: string): boolean {
  try {
    execFileSync('git', ['rev-parse', '--verify', '--quiet', ref], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function listTests(files: string[]): Promise<Test[]> {
  if (files.length === 0) return [];
  const { stdout } = await run(
    process.execPath,
    [bin('vitest', 'vitest.mjs'), 'list', ...files, '--json', '--config', 'vitest.prove.config.ts'],
    { maxBuffer: Infinity },
  );
  const wanted = new Set(files);
  return (
    (JSON.parse(stdout) as Test[])
      .map(({ file, name }) => ({ file: slashes(path.relative(root, file)), name }))
      .filter(({ file }) => wanted.has(file))
      // Vitest lists files in the order they finish loading, which changes from run to run.
      .sort((a, b) => files.indexOf(a.file) - files.indexOf(b.file))
  );
}

interface Result {
  report: Report;
  sightings: Sighting[];
}

async function breakAndTest(
  scope: Scope,
  folder: string,
  onlyOnTrial = false,
): Promise<Result | undefined> {
  if (scope.toBreak.length === 0) return undefined;
  const directory = path.resolve(folder);
  mkdirSync(directory, { recursive: true });
  const args = [bin('@stryker-mutator/core', 'bin/stryker.js'), 'run'];
  args.push('--mutate', scope.toBreak.join(','));
  if (onlyOnTrial) args.push('--testFiles', scope.onTrial.join(','));
  let log: string;
  try {
    const { stdout } = await run(process.execPath, args, {
      env: { ...process.env, PROVE_DIR: directory },
      maxBuffer: Infinity,
    });
    log = stdout;
  } catch (error) {
    const { stdout = '', stderr = '' } = error as { stdout?: string; stderr?: string };
    if (stdout.includes('There were failed tests in the initial test run')) {
      say('Some of these tests already fail, before anything was broken on purpose.');
      say('Fix them first, then prove them. To see them: npm test');
      process.exit(1);
    }
    throw new Error(`Stryker did not finish:\n${stdout}\n${stderr}`, { cause: error });
  }
  const result = readResult(directory);
  if (!result) {
    // Stryker writes nothing when no test imports the code it broke.
    if (!log.includes('No tests were found')) {
      throw new Error(`Stryker finished without writing a report:\n${log}`);
    }
    say(`NO TESTS: nothing tests ${scope.toBreak.join(', ')}`);
  }
  return result;
}

/** What Stryker and the witness wrote down in this folder, or nothing where no test was involved. */
function readResult(directory: string): Result | undefined {
  const report = path.join(directory, 'mutation.json');
  if (!existsSync(report)) return undefined;
  return {
    report: JSON.parse(readFileSync(report, 'utf8')) as Report,
    sightings: readdirSync(directory)
      .filter((name) => name.startsWith('witness-'))
      .flatMap((name) => readFileSync(path.join(directory, name), 'utf8').split('\n'))
      .filter(Boolean)
      .map((line) => JSON.parse(line) as Sighting),
  };
}

function printRecords(records: TestRecord[]): void {
  let file = '';
  for (const record of records) {
    if (record.file !== file) say(`\n${record.file}`);
    file = record.file;
    say(`  ${record.caught > 0 ? '✓' : '✗'} caught ${record.caught}: ${record.name}`);
  }
}

function bin(name: string, file: string): string {
  return path.resolve('node_modules', name, file);
}

function slashes(file: string): string {
  return file.split(path.sep).join('/');
}

function say(line: string): void {
  console.log(line);
}
