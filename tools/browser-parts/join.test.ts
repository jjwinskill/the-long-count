import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { problemsIn, testsIn, type Ran, type Report } from './join.ts';

/** A report with these tests in it, each in both windows, as Playwright nests them. */
function report(ids: readonly string[], status?: Ran['status'], windows = ['phone', 'desktop']) {
  const spec = (id: string) => ({
    id,
    title: `test ${id}`,
    tests: windows.map((projectName) => ({ projectName, ...(status && { status }) })),
  });
  const [first = [], ...rest] = ids.map((id) => [spec(id)]);
  const suites = [
    {
      title: 'a.spec.ts',
      file: 'a.spec.ts',
      specs: first,
      suites: rest.map((specs) => ({ title: 'a group', file: 'a.spec.ts', specs })),
    },
  ];
  return { suites } as Report;
}

const all = report(['1', '2', '3']);

test('parts that together ran every test once, and passed, have nothing wrong with them', () => {
  expect(testsIn(all)).toHaveLength(6);
  expect(problemsIn(all, [report(['1', '2'], 'expected'), report(['3'], 'expected')])).toEqual([]);
  // One that's only for the other window is skipped in this one, and that's fine.
  expect(problemsIn(all, [report(['1', '2'], 'expected'), report(['3'], 'skipped')])).toEqual([]);
});

test('a test that failed, that was only luck, or that no part ran is named', () => {
  const problems = (...parts: Report[]) => problemsIn(all, parts);
  const most = report(['1', '2'], 'expected');
  expect(problems(most, report(['3'], 'unexpected'))).toEqual([
    'unexpected: [phone] a.spec.ts test 3',
    'unexpected: [desktop] a.spec.ts test 3',
  ]);
  expect(problems(most, report(['3'], 'flaky')).join()).toContain('flaky: [phone]');
  expect(problems(most, report(['3'])).join()).toContain('never finished: [phone]');
  // A part that never came, and one that left out a window.
  expect(problems(most)).toEqual([
    'No part ran it: [phone] a.spec.ts test 3',
    'No part ran it: [desktop] a.spec.ts test 3',
  ]);
  expect(problems(most, report(['3'], 'expected', ['phone']))).toEqual([
    'No part ran it: [desktop] a.spec.ts test 3',
  ]);
});

test('parts that don’t belong together are refused', () => {
  const twice = [report(['1', '2', '3'], 'expected'), report(['3'], 'expected')];
  expect(problemsIn(all, twice).join()).toContain('Ran 2 times: [phone] a.spec.ts test 3');
  const other = problemsIn(all, [report(['1', '2', '3', '4'], 'expected')]);
  expect(other.join()).toContain('Not in the list: [phone] a.spec.ts test 4');
  expect(problemsIn(report([]), []).join()).toContain('no tests at all');
  const broken = { ...report(['1', '2', '3'], 'expected'), errors: [{ message: 'It fell over' }] };
  expect(problemsIn(all, [broken])).toEqual(['Part 1 had an error: It fell over']);
});

test('the pipeline runs every part that it splits the browser tests into, and then joins them', () => {
  const pipeline = readFileSync('.github/workflows/pull-request.yml', 'utf8');
  const [, parts] = /e2e-part:[^]*?part: \[([\d, ]+)\]/.exec(pipeline)!;
  const numbers = parts!.split(',').map(Number);
  expect(numbers.length).toBeGreaterThan(1);
  expect(numbers).toEqual(numbers.map((_, at) => at + 1));
  // Out of as many as there are, so that adding one to the list is all it takes.
  expect(pipeline).toContain('--shard=${{ matrix.part }}/${{ strategy.job-total }}');
  // One part that fails doesn't stop the others, and the last job waits for all of them.
  expect(pipeline).toMatch(/e2e-part:[^]*?fail-fast: false[^]*?\n {2}e2e:\n[^]*?needs: e2e-part/);
  expect(pipeline).toContain('npm run e2e:join');
  expect(pipeline).not.toContain('continue-on-error');
});
