export interface Test {
  file: string;
  name: string;
}

/**
 * The tests with no finished entry in docs/break-log.md. An entry is a heading with the test's file
 * and full name, and under it what was broken and what the failure looked like.
 */
export function missingEntries(tests: readonly Test[], log: string): Test[] {
  const finished = new Set<string>();
  // Examples inside code fences aren't entries.
  const entries = log.replace(/^```.*?^```$/gms, '').split(/^### /m);
  for (const entry of entries.slice(1)) {
    const [heading = '', ...rest] = entry.split('\n');
    const body = rest.join('\n').split(/^#/m)[0] ?? '';
    if (/^- \*\*Broke:\*\* \S/m.test(body) && /^- \*\*Saw:\*\* \S/m.test(body)) {
      finished.add(heading.trim());
    }
  }
  return tests.filter((test) => !finished.has(headingFor(test)));
}

export function headingFor({ file, name }: Test): string {
  return `\`${file}\` ${name}`;
}
