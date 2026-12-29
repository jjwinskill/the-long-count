import { ESLint } from 'eslint';
import tseslint from 'typescript-eslint';
import { describe, expect, test } from 'vitest';

// The real lint settings. Only the checks that need a file on disk are off, since these files
// don't exist.
const eslint = new ESLint({
  overrideConfig: [
    tseslint.configs.disableTypeChecked,
    { languageOptions: { parserOptions: { projectService: false } } },
  ],
});

/** What lint says about this code, as "rule: message". */
async function complaints(file: string, code: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: file });
  return (result?.messages ?? [])
    .filter(({ ruleId }) => ruleId !== '@typescript-eslint/no-unused-vars')
    .map(({ ruleId, message }) => `${ruleId}: ${message}`);
}

const FOLDERS = [
  'src/engine',
  'src/counting',
  'src/progress',
  'src/heat',
  'src/table',
  'src/ui',
  'src/story',
  'src/audio',
  'tools',
];

// Copied by hand from the folder table in docs/plan.md, so a slip in tools/folders.ts shows up.
const PLAN: Record<string, string[]> = {
  'src/engine': [],
  'src/counting': ['src/engine'],
  'src/progress': ['src/engine', 'src/counting', 'src/heat'],
  'src/heat': ['src/engine', 'src/counting'],
  'src/table': ['src/engine', 'src/counting', 'src/progress', 'src/heat'],
  'src/ui': [
    'src/engine',
    'src/counting',
    'src/progress',
    'src/heat',
    'src/table',
    'src/story',
    'src/audio',
  ],
  'src/story': ['src/progress'],
  'src/audio': [],
  tools: ['src/engine', 'src/counting', 'src/progress', 'src/heat'],
};

describe('folder imports', { timeout: 30_000 }, () => {
  test('each folder can import exactly what the plan allows', async () => {
    const allowed: Record<string, string[]> = {};
    for (const from of FOLDERS) {
      allowed[from] = [];
      const up = from === 'tools' ? '..' : '../..';
      for (const to of FOLDERS.filter((folder) => folder !== from)) {
        const said = await complaints(`${from}/a.ts`, `import '${up}/${to}/b.ts';`);
        if (said.length === 0) allowed[from].push(to);
      }
    }
    expect(allowed).toEqual(PLAN);
  });

  test('no folder can import the files that start the app', async () => {
    const said = await Promise.all(
      FOLDERS.map((from) =>
        complaints(`${from}/a.ts`, `import '${from === 'tools' ? '../src' : '..'}/main.tsx';`),
      ),
    );
    expect(said.map((messages) => messages.length)).toEqual(FOLDERS.map(() => 1));
  });

  test('every way of writing an import is checked', async () => {
    const ways = [
      `import { App } from '../ui/App.tsx';`,
      `import type { App } from '../ui/App.tsx';`,
      `export { App } from '../ui/App.tsx';`,
      `export * from '../ui/App.tsx';`,
      `export const app = import('../ui/App.tsx');`,
      `export type App = typeof import('../ui/App.tsx');`,
      `import '/src/ui/App.tsx';`,
      `import './../engine/../ui/App.tsx';`,
    ];
    const said = await Promise.all(ways.map((code) => complaints('src/engine/a.ts', code)));
    expect(said.map(([first]) => first)).toEqual(
      ways.map(
        () =>
          'project/folder-imports: src/engine/ may not import from src/ui/. It may import from: nothing. The folder table is in docs/plan.md.',
      ),
    );
  });

  test('a folder missing from the table is refused', async () => {
    expect(await complaints('src/cheats/a.ts', 'export {};')).toEqual([
      'project/folder-imports: src/cheats/ is not in the folder table. Add it to tools/folders.ts and docs/plan.md first.',
    ]);
  });
});

describe('core code', { timeout: 30_000 }, () => {
  const CORE = ['src/engine', 'src/counting', 'src/progress', 'src/heat'];

  /** The lines of code that lint let through, in any core folder. */
  async function letThrough(lines: string[]): Promise<string[]> {
    const passed: string[] = [];
    for (const folder of CORE) {
      for (const line of lines) {
        if ((await complaints(`${folder}/a.ts`, line)).length === 0) passed.push(line);
      }
    }
    return passed;
  }

  test('random numbers are refused', async () => {
    expect(
      await letThrough([
        'export const n = Math.random();',
        `export const n = Math['random']();`,
        'export const { random } = Math;',
        'export const n = globalThis.Math.random();',
        'export const n = crypto.getRandomValues(new Uint8Array(1));',
        'export const n = globalThis.crypto.randomUUID();',
        `import { randomInt } from 'node:crypto'; export const n = randomInt(6);`,
      ]),
    ).toEqual([]);
  });

  test('Math is only allowed as Math.name, so random numbers cannot hide', async () => {
    expect(
      await letThrough([
        `const m = Math; export const n = m['random']();`,
        'const m = Math; export const { random } = m;',
        `const key = 'random'; export const n = Math[key]();`,
        'export const { floor } = Math;',
        'export const maths = [Math];',
        'export const roll = (source = Math) => source;',
        `const m = globalThis.Math; export const n = m['random']();`,
        `const g = globalThis; export const n = g['Math']['random']();`,
      ]),
    ).toEqual([]);
  });

  test('the clock is refused', async () => {
    expect(
      await letThrough([
        'export const now = Date.now();',
        'export const now = new Date();',
        'export const now = Date();',
        'export const roll = (seed = Date.now()) => seed;',
        'const Clock = Date; export const now = new Clock();',
        'export const now = globalThis.Date.now();',
        'const g = globalThis; export const now = g.Date.now();',
        'export const now = performance.now();',
        'export const now = Temporal.Now.instant();',
      ]),
    ).toEqual([]);
  });

  test('browser code is refused', async () => {
    expect(
      await letThrough([
        `export const el = document.getElementById('table');`,
        'export const width = window.innerWidth;',
        `export const save = localStorage.getItem('save');`,
        `export const el = globalThis.document.body;`,
        'requestAnimationFrame(() => undefined);',
        'setTimeout(() => undefined, 100);',
        'export const base = import.meta.url;',
        `import { useState } from 'react'; export { useState };`,
        `import { Application } from 'pixi.js'; export { Application };`,
      ]),
    ).toEqual([]);
  });

  test('a comment cannot switch the rules off', async () => {
    const said = await complaints(
      'src/engine/a.ts',
      '// eslint-disable-next-line\nexport const n = Math.random();',
    );
    expect(said.join()).toContain('Chance enters in one place');
  });

  test('ordinary code, and tests that use Vitest, are let through', async () => {
    const code = 'export const n = Math.floor(1.5) + [1, 2].map(Math.abs).length;';
    expect(await complaints('src/engine/a.ts', code)).toEqual([]);
    expect(
      await complaints(
        'src/engine/a.test.ts',
        `import { expect, test } from 'vitest'; test('a', () => { expect(1).toBe(1); });`,
      ),
    ).toEqual([]);
  });
});

describe('tests', { timeout: 30_000 }, () => {
  test('a skipped test is refused', async () => {
    expect(await complaints('src/ui/a.test.ts', `test.skip('later', () => {});`)).toHaveLength(1);
    expect(await complaints('src/engine/a.test.ts', `it.todo('later');`)).toHaveLength(1);
  });

  test('a check inside shared setup is refused', async () => {
    const code = 'beforeEach(() => { expect(1).toBe(1); });';
    expect(await complaints('src/engine/a.test.ts', code)).toHaveLength(1);
  });

  test('random numbers are refused in any test', async () => {
    for (const file of ['src/ui/a.test.tsx', 'tools/a.test.ts', 'e2e/a.spec.ts']) {
      expect(await complaints(file, 'export const n = Math.random();'), file).toHaveLength(1);
    }
  });
});
