import type { Sighting } from './witness.ts';

/** The parts of Stryker's report this check relies on. */
export interface Report {
  config?: { disableBail?: boolean };
  files: Record<string, { mutants: Break[] }>;
  testFiles?: Record<string, { tests: { id: string; name: string }[] }>;
}

export interface Break {
  id: string;
  mutatorName: string;
  replacement?: string;
  status: string;
  location: { start: { line: number } };
  /** Every test that failed because of this break. */
  killedBy?: string[];
}

export interface Test {
  file: string;
  name: string;
}

export interface TestRecord extends Test {
  /** Breaks this test caught with a check of its own. */
  caught: number;
  /** Breaks that made it crash instead. These don't count. */
  crashed: number;
}

/** Adds up what each test caught, over one or more runs. */
export class Tally {
  readonly #records = new Map<string, TestRecord>();

  /** `tests` is every test on trial, listed by Vitest and not by Stryker, which leaves some out. */
  constructor(tests: readonly Test[]) {
    for (const { file, name } of tests) {
      this.#records.set(key(file, name), { file, name, caught: 0, crashed: 0 });
    }
  }

  add(report: Report, sightings: readonly Sighting[]): void {
    if (report.config?.disableBail !== true) {
      throw new Error('Stryker stopped at the first failure, so its report leaves out tests.');
    }
    const names = new Map<string, string>();
    for (const [file, { tests }] of Object.entries(report.testFiles ?? {})) {
      for (const { id, name } of tests) names.set(id, key(file, name));
    }
    const ownChecks = new Set(
      sightings
        .filter(({ onItsOwnCheck }) => onItsOwnCheck)
        .map(({ mutant, file, test }) => `${mutant} ${key(file, test)}`),
    );
    for (const { mutants } of Object.values(report.files)) {
      for (const { id, status, killedBy = [] } of mutants) {
        if (status !== 'Killed') continue;
        for (const testId of killedBy) {
          const test = names.get(testId);
          const record = test === undefined ? undefined : this.#records.get(test);
          if (test === undefined || !record) continue;
          // Stryker saw it fail, and the witness saw why.
          if (ownChecks.has(`${id} ${test}`)) record.caught += 1;
          else record.crashed += 1;
        }
      }
    }
  }

  get records(): TestRecord[] {
    return [...this.#records.values()];
  }

  /** The tests that caught nothing. */
  get hollow(): TestRecord[] {
    return this.records.filter(({ caught }) => caught === 0);
  }
}

/** Tests in one file with the same full name. Stryker counts them as one, so one can hide another. */
export function sameNames(tests: readonly Test[]): Test[] {
  const seen = new Set<string>();
  const repeated = new Map<string, Test>();
  for (const test of tests) {
    const id = key(test.file, test.name);
    if (seen.has(id)) repeated.set(id, test);
    seen.add(id);
  }
  return [...repeated.values()];
}

/** Breaks that no test noticed, as "file:line what changed". */
export function missedBreaks(report: Report): string[] {
  const missed = Object.entries(report.files).flatMap(([file, { mutants }]) =>
    mutants
      .filter(({ status }) => status === 'Survived' || status === 'NoCoverage')
      .map(
        ({ location, mutatorName, replacement = '' }) =>
          `${file}:${location.start.line} ${mutatorName}: ${replacement.replace(/\s+/g, ' ').slice(0, 60)}`,
      ),
  );
  return missed.sort((a, b) => a.localeCompare(b, 'en', { numeric: true }));
}

export function countBreaks(report: Report): number {
  return Object.values(report.files).reduce((sum, { mutants }) => sum + mutants.length, 0);
}

function key(file: string, name: string): string {
  return `${file} > ${name}`;
}
