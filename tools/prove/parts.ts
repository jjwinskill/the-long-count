import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Scope } from './scope.ts';

/** One part of a proof that's split over several computers, and what it was a part of. */
export interface Part {
  number: number;
  of: number;
  /** The whole proof, as this part saw it. */
  whole: Whole;
  /** What this part broke. */
  broke: string[];
}

export interface Whole extends Scope {
  /** Changes with every letter of the core code and its tests. */
  code: string;
}

/** What a proof is about: what it covers, and the code as it is now. */
export function wholeOf({ onTrial, toBreak }: Scope, files: readonly string[]): Whole {
  const code = createHash('sha256');
  for (const file of files) code.update(`${file}\0`).update(readFileSync(file)).update('\0');
  return { onTrial, toBreak, code: code.digest('hex') };
}

/** `2/5` is the second of five. */
export function readPart(text: string): Pick<Part, 'number' | 'of'> {
  const [, number, of] = /^(\d+)\/(\d+)$/.exec(text) ?? [];
  const part = { number: Number(number), of: Number(of) };
  if (part.number >= 1 && part.number <= part.of) return part;
  throw new Error(`"${text}" isn't a part of a proof. Write it as 2/5, for the second of five.`);
}

/** Every part has a folder of its own, with the reports in it. */
export function folderOf(parts: string, number: number): string {
  return path.join(parts, String(number));
}

/** An empty folder for a part. Whatever was left there by an earlier proof is gone. */
export function clearPart(parts: string, number: number): string {
  const folder = folderOf(parts, number);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  return folder;
}

const NOTE = 'part.json';

/** Written last, so that a part which didn't finish isn't taken for one that did. */
export function finishPart(parts: string, part: Part): void {
  writeFileSync(path.join(folderOf(parts, part.number), NOTE), JSON.stringify(part));
}

export function findParts(parts: string): Part[] {
  if (!existsSync(parts)) return [];
  return readdirSync(parts)
    .map((name) => path.join(parts, name, NOTE))
    .filter((file) => existsSync(file))
    .map((file) => JSON.parse(readFileSync(file, 'utf8')) as Part)
    .sort((a, b) => a.number - b.number);
}

/**
 * Why these parts aren't the whole proof, or nothing if they are. A part that's missing could have
 * held the only break that a test catches, or a test that nobody has heard of.
 */
export function whatsMissing(found: readonly Part[], whole: Whole): string[] {
  const [first] = found;
  if (!first) return ['There are no finished parts to put together.'];
  const { of } = first;
  const wrong: string[] = [];
  for (let number = 1; number <= of; number++) {
    if (!found.some((part) => part.number === number && part.of === of)) {
      wrong.push(`Part ${number} of ${of} is missing, or it didn't finish.`);
    }
  }
  for (const part of found) {
    if (part.of !== of) {
      wrong.push(`Part ${part.number} of ${part.of} is left over from another proof.`);
    } else if (JSON.stringify(part.whole) !== JSON.stringify(whole)) {
      wrong.push(`Part ${part.number} was made for other code than what's here now.`);
    }
  }
  const broken = found.flatMap(({ broke }) => broke).sort();
  if (wrong.length === 0 && JSON.stringify(broken) !== JSON.stringify([...whole.toBreak].sort())) {
    wrong.push(`Together they broke other files than the whole proof does: ${broken.join(', ')}`);
  }
  return wrong;
}
