/**
 * npm run simulate                      lists the studies
 * npm run simulate house-edge           runs one, or several by name
 * npm run simulate all                  runs them all
 *
 *   --small       the short version that the pipeline runs
 *   --workers 4   how many processor cores to use. It changes the time, never the numbers
 *   --write       puts the tables into docs/research/simulation-results.md
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { parseArgs } from 'node:util';
import { Crew, USUAL_WORKERS } from './crew.ts';
import { putInto } from './results-page.ts';
import { runStudy, STUDIES } from './studies.ts';

const PAGE = 'docs/research/simulation-results.md';

const { values: options, positionals: names } = parseArgs({
  allowPositionals: true,
  options: {
    small: { type: 'boolean', default: false },
    workers: { type: 'string', default: String(USUAL_WORKERS) },
    write: { type: 'boolean', default: false },
  },
});

const chosen = names.includes('all') ? STUDIES : STUDIES.filter(({ name }) => names.includes(name));
const unknown = names.filter((name) => name !== 'all' && !STUDIES.some((one) => one.name === name));

if (chosen.length === 0 || unknown.length > 0) {
  if (unknown.length > 0) console.error(`There's no study called ${unknown.join(' or ')}.\n`);
  console.log(['The studies:', ...STUDIES.map(({ name }) => `  ${name}`)].join('\n'));
  process.exitCode = unknown.length > 0 ? 1 : 0;
} else if (options.write && options.small) {
  console.error('A small run only shows that everything works. Its numbers are too rough to keep.');
  process.exitCode = 1;
} else {
  const crew = new Crew(Number(options.workers));
  try {
    for (const study of chosen) {
      const start = performance.now();
      const result = await runStudy(study, crew, options.small ? 'small' : 'full');
      console.log(`## ${study.name}\n\n${result}\n`);
      console.error(`(${((performance.now() - start) / 1000).toFixed(0)} seconds)\n`);
      if (options.write)
        writeFileSync(PAGE, putInto(readFileSync(PAGE, 'utf8'), study.name, result));
    }
  } finally {
    await crew.close();
  }
}
