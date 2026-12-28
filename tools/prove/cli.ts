/**
 * npm run prove        proves the tests for core code that changed since main
 * npm run prove:all    proves every core test
 *
 * Stryker breaks the code in many small ways and runs the tests against each break. This fails if
 * any test on trial caught none of them, and names it. Why it works this way: docs/adr/0003 and 0004.
 */
import { execFile, execFileSync } from 'node:child_process';
import { existsSync, globSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { parseArgs, promisify } from 'node:util';
import { CORE } from '../folders.ts';
import { changedOnly, changesTheProof, everything, ImportMap, widen, type Scope } from './scope.ts';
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
const { values: options } = parseArgs({
  options: { all: { type: 'boolean', default: false }, base: { type: 'string' } },
});

process.exitCode = await prove();

async function prove(): Promise<number> {
  rmSync(reports, { recursive: true, force: true });
  const files = globSync(CORE.map((folder) => `${folder}/**/*.ts`))
    .map(slashes)
    .sort();
  const imports = new ImportMap(root);
  const scope = chooseScope(files, imports);

  if (scope.onTrial.length === 0 && scope.toBreak.length === 0) {
    say('No core code or core tests changed, so there is nothing to prove.');
    say('To prove everything anyway: npm run prove:all');
    return 0;
  }
  say(`Breaking: ${scope.toBreak.join(', ') || 'nothing'}`);
  say(`On trial: ${scope.onTrial.join(', ') || 'no tests'}\n`);

  // Vitest's list and Stryker's run don't depend on each other.
  const [tests, first] = await Promise.all([listTests(scope.onTrial), breakAndTest(scope, 1)]);
  const tally = new Tally(tests);
  const missed: string[] = [];
  let breaks = 0;
  const include = (result: Result | undefined) => {
    if (!result) return;
    tally.add(result.report, result.sightings);
    missed.push(...missedBreaks(result.report));
    breaks += countBreaks(result.report);
  };
  include(first);

  if (tally.hollow.length > 0) {
    // Before naming a test, give it breaks in everything it can reach, not only what it imports.
    const suspects = [...new Set(tally.hollow.map(({ file }) => file))];
    const wider = widen(suspects, new Set(scope.toBreak), imports);
    if (wider.toBreak.length > 0) {
      say(`Some tests caught nothing yet. Also breaking: ${wider.toBreak.join(', ')}\n`);
      include(await breakAndTest(wider, 2));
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

async function breakAndTest(scope: Scope, round: number): Promise<Result | undefined> {
  if (scope.toBreak.length === 0) return undefined;
  const directory = path.resolve(reports, String(round));
  mkdirSync(directory, { recursive: true });
  const args = [bin('@stryker-mutator/core', 'bin/stryker.js'), 'run'];
  args.push('--mutate', scope.toBreak.join(','));
  if (round > 1) args.push('--testFiles', scope.onTrial.join(','));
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
  const report = path.join(directory, 'mutation.json');
  if (!existsSync(report)) {
    // Stryker writes nothing when no test imports the code it broke.
    if (!log.includes('No tests were found')) {
      throw new Error(`Stryker finished without writing a report:\n${log}`);
    }
    say(`NO TESTS: nothing tests ${scope.toBreak.join(', ')}`);
    return undefined;
  }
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
