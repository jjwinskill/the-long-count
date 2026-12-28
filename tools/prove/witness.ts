import { appendFileSync } from 'node:fs';
import path from 'node:path';
import { afterEach, inject } from 'vitest';

/**
 * Runs beside every test while Stryker breaks the code, and writes down how each failure came about.
 *
 * Stryker's report says which tests failed for each break, but not why. When shared setup crashes,
 * every test in the file fails with it, including one that checks nothing. So a break counts as
 * caught only if the test failed on a check of its own, and this file is the witness to that.
 */
export interface Sighting {
  /** Stryker's number for the break. */
  mutant: string;
  /** The test file, from the project root. */
  file: string;
  /** The full test name, with its groups. */
  test: string;
  /** False when it crashed, or when shared setup failed before the test began. */
  onItsOwnCheck: boolean;
}

declare module 'vitest' {
  // Handed over by Stryker's Vitest runner.
  interface ProvidedContext {
    mode: 'dry-run' | 'mutant';
    activeMutant: string;
  }
}

const directory = process.env.PROVE_DIR;

afterEach(({ task }) => {
  if (!directory || inject('mode') !== 'mutant' || task.result?.state !== 'fail') return;
  // Still "run" means the setup never finished.
  const setupFailed = task.result.hooks?.beforeEach === 'run';
  const sighting: Sighting = {
    mutant: inject('activeMutant'),
    file: path.relative(process.cwd(), task.file.filepath).split(path.sep).join('/'),
    test: task.fullTestName,
    onItsOwnCheck: !setupFailed && (task.result.errors ?? []).some(isFailedCheck),
  };
  // One file for each process, so that parallel runs don't write over each other.
  appendFileSync(
    path.join(directory, `witness-${process.pid}.jsonl`),
    `${JSON.stringify(sighting)}\n`,
  );
});

function isFailedCheck(error: { name?: string; message: string; cause?: unknown }): boolean {
  if (error.name === 'AssertionError') return true;
  if (/^Snapshot `.*` mismatched/s.test(error.message)) return true;
  // Property tests wrap the failed check in an error of their own.
  const { cause } = error;
  return typeof cause === 'object' && cause !== null && isFailedCheck(cause as typeof error);
}
