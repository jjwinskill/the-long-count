/** One browser test in one window, as Playwright's JSON (JavaScript Object Notation) report has it. */
export interface Ran {
  /**
   * The window, the file, the groups and the title. Nothing else tells one from another: the report
   * has an ID for each test too, but it's another one when only one of the two windows was in a part.
   */
  name: string;
  /** `null` for one that's only listed. */
  status: 'expected' | 'unexpected' | 'flaky' | 'skipped' | null;
}

interface Suite {
  title: string;
  file: string;
  specs: {
    title: string;
    tests: { projectName: string; status?: Ran['status'] }[];
  }[];
  suites?: Suite[];
}

/** What a report has to have in it for this. */
export interface Report {
  suites: Suite[];
  errors?: { message?: string }[];
}

/** Every test in a report, once for each window it's for. */
export function runsIn({ suites }: Report): Ran[] {
  const found: Ran[] = [];
  const collect = ({ file, specs, suites = [] }: Suite, groups: readonly string[]) => {
    for (const { title, tests } of specs) {
      for (const { projectName, status = null } of tests) {
        const name = `[${projectName}] ${file} ${[...groups, title].join(' > ')}`;
        found.push({ name, status });
      }
    }
    for (const group of suites) collect(group, [...groups, group.title]);
  };
  // The outermost ones are the files themselves.
  for (const file of suites) collect(file, []);
  return found;
}

/**
 * What's wrong with the parts taken together: a test that no part ran, one that isn't in the list, or
 * one that didn't pass. No part can tell whether another one left something out, so only this can.
 */
export function problemsIn(all: Report, parts: readonly Report[]): string[] {
  const problems = parts.flatMap(({ errors = [] }, at) =>
    errors.map(({ message = 'no message' }) => `Part ${at + 1} had an error: ${message}`),
  );
  const listed = runsIn(all);
  if (listed.length === 0) problems.push('There are no tests at all.');
  const ran = parts.flatMap(runsIn);
  const times = new Map<string, number>();
  for (const { name, status } of ran) {
    times.set(name, (times.get(name) ?? 0) + 1);
    if (!listed.some((one) => one.name === name)) problems.push(`Not in the list: ${name}`);
    if (status !== 'expected' && status !== 'skipped') {
      problems.push(`${status ?? 'never finished'}: ${name}`);
    }
  }
  for (const { name } of listed) {
    const often = times.get(name) ?? 0;
    if (often === 0) problems.push(`No part ran it: ${name}`);
    if (often > 1) problems.push(`Ran ${often} times: ${name}`);
  }
  return problems;
}
