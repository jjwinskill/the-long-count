import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const pipeline = readFileSync('.github/workflows/pull-request.yml', 'utf8');
/** Each job by its name in the file, with everything that's in it. */
const jobs = new Map(
  [
    ...pipeline.split('\njobs:\n')[1]!.matchAll(/^ {2}([\w-]+):\n((?: {4}.*\n|\n| {2}#.*\n)*)/gm),
  ].map(([, name, all]) => [name!, all!]),
);

test('a job that waits for others gives its verdict when one of them fails, too', () => {
  const waiting = [...jobs].filter(([, all]) => /^ {4}needs:/m.test(all));
  // It would be skipped otherwise, and a skipped check counts as passed.
  const skipped = waiting.filter(([, all]) => !/^ {4}if: \$\{\{ !cancelled\(\) \}\}$/m.test(all));
  expect(waiting.map(([name]) => name)).toEqual(['e2e', 'prove']);
  expect(skipped.map(([name]) => name)).toEqual([]);
});

test('the pipeline runs every part that it splits the proof into, and then asks for the verdict', () => {
  const [parts, verdict] = [jobs.get('prove-part')!, jobs.get('prove')!];
  const numbers = /part: \[([\d, ]+)\]/.exec(parts)![1]!.split(',').map(Number);
  expect(numbers.length).toBeGreaterThan(1);
  expect(numbers).toEqual(numbers.map((_, at) => at + 1));
  // Out of as many as there are, so that adding one to the list is all it takes.
  expect(parts).toContain('npm run prove -- --part ${{ matrix.part }}/${{ strategy.job-total }}');
  // One part that falls over doesn't stop the others, and a part that left nothing behind is missed.
  expect(parts).toContain('fail-fast: false');
  expect(parts).toContain('if-no-files-found: error');
  expect(verdict).toMatch(/^ {4}needs: prove-part$/m);
  expect(verdict).toContain('npm run prove -- --join');
  expect(parts + verdict).not.toContain('continue-on-error');
});

test('the browser tests run where the browsers of the installed Playwright are', () => {
  const { version } = JSON.parse(
    readFileSync('node_modules/@playwright/test/package.json', 'utf8'),
  ) as { version: string };
  // One that's newer or older looks for browsers that aren't there, and every test fails.
  expect(jobs.get('e2e-part')).toContain(
    `\n    container: mcr.microsoft.com/playwright:v${version}-`,
  );
});
