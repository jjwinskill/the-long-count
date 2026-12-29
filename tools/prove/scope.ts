import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';
import { isCore } from '../folders.ts';

/** What one run of the proof has to cover. File names are from the project root. */
export interface Scope {
  /** Test files whose every test must catch a break. */
  onTrial: string[];
  /** Code to break. */
  toBreak: string[];
}

export function isTest(file: string): boolean {
  return /\.test\.ts$/.test(file);
}

/** Core code that can be broken: not tests, and not the helpers tests share. */
export function isBreakable(file: string): boolean {
  return (
    isCore(file) && /\.ts$/.test(file) && !isTest(file) && !/^src\/[^/]+\/testing\//.test(file)
  );
}

/** Changes to these change what a proof means, so everything is proved again. */
export function changesTheProof(file: string): boolean {
  return (
    file.startsWith('tools/prove/') ||
    file === 'stryker.config.js' ||
    file === 'vitest.prove.config.ts'
  );
}

export class ImportMap {
  readonly #root: string;
  readonly #direct = new Map<string, string[]>();

  constructor(root: string) {
    this.#root = root;
  }

  /** The project files this file imports itself. */
  direct(file: string): string[] {
    const known = this.#direct.get(file);
    if (known) return known;
    const found = ts
      .preProcessFile(readFileSync(path.join(this.#root, file), 'utf8'))
      .importedFiles.map(({ fileName }) => fileName)
      .filter((name) => name.startsWith('.'))
      .map((name) => path.posix.join(path.posix.dirname(file), name))
      .filter((name) => existsSync(path.join(this.#root, name)));
    this.#direct.set(file, found);
    return found;
  }

  /** Every project file this file reaches, through any number of imports. */
  reach(file: string): string[] {
    const seen = new Set<string>();
    const waiting = [file];
    for (let next = waiting.pop(); next !== undefined; next = waiting.pop()) {
      for (const found of this.direct(next)) {
        if (seen.has(found)) continue;
        seen.add(found);
        waiting.push(found);
      }
    }
    return [...seen];
  }
}

export function everything(files: readonly string[]): Scope {
  return {
    onTrial: files.filter((file) => isCore(file) && isTest(file)),
    toBreak: files.filter(isBreakable),
  };
}

/**
 * The changed code, plus the tests that changed or that import something that did. Those tests get
 * breaks in the code they import directly. A test that catches none of them isn't guilty yet: the
 * caller widens the search with `widen` first.
 */
export function changedOnly(
  files: readonly string[],
  changed: ReadonlySet<string>,
  imports: ImportMap,
): Scope {
  const onTrial = files.filter(
    (file) =>
      isCore(file) &&
      isTest(file) &&
      (changed.has(file) || imports.direct(file).some((found) => changed.has(found))),
  );
  const toBreak = new Set([
    ...files.filter((file) => isBreakable(file) && changed.has(file)),
    ...onTrial.flatMap((file) => imports.direct(file)).filter(isBreakable),
  ]);
  return { onTrial, toBreak: [...toBreak].sort() };
}

/**
 * Deals the code to break out to so many parts, for as many computers. Every file is in exactly one
 * of them. A break takes as long as the tests that notice it, so a file weighs more the bigger it is
 * and the more test files get to it. The same files are always dealt the same way.
 */
export function deal(toBreak: readonly string[], parts: number, weigh: Weigh): string[][] {
  const dealt = Array.from({ length: parts }, () => ({ files: [] as string[], weight: 0 }));
  const heaviestFirst = toBreak
    .map((file) => ({ file, weight: weigh(file) }))
    .sort((a, b) => b.weight - a.weight || (a.file < b.file ? -1 : 1));
  for (const { file, weight } of heaviestFirst) {
    const lightest = dealt.reduce((one, other) => (other.weight < one.weight ? other : one));
    lightest.files.push(file);
    lightest.weight += weight;
  }
  return dealt.map(({ files }) => files.sort());
}

export type Weigh = (file: string) => number;

/** About how long it takes to prove a file, beside the others. */
export function weightsIn(root: string, files: readonly string[], imports: ImportMap): Weigh {
  const reached = files.filter(isTest).map((file) => new Set(imports.reach(file)));
  return (file) =>
    statSync(path.join(root, file)).size * (1 + reached.filter((all) => all.has(file)).length);
}

/** Everything these tests can reach that hasn't been broken yet. */
export function widen(
  suspects: readonly string[],
  broken: ReadonlySet<string>,
  imports: ImportMap,
): Scope {
  const reached = new Set(suspects.flatMap((file) => imports.reach(file)));
  return {
    onTrial: [...suspects],
    toBreak: [...reached].filter((file) => isBreakable(file) && !broken.has(file)).sort(),
  };
}
