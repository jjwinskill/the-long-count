import { execFile, execFileSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, test } from 'vitest';
import { deal } from './scope.ts';
import { Tally } from './verdict.ts';

// Each test builds a tiny project around the real proof tool and its real settings, then runs it.

const made: string[] = [];

afterAll(() => {
  for (const directory of made) rmSync(directory, { recursive: true, force: true });
});

type Files = Record<string, string>;

function project(files: Files): string {
  const directory = mkdtempSync(path.join(tmpdir(), 'prove-'));
  made.push(directory);
  for (const name of ['package.json', 'vitest.prove.config.ts', 'tools']) {
    cpSync(name, path.join(directory, name), { recursive: true });
  }
  // Several of these run at once, so each gets fewer workers than a real run.
  cpSync('stryker.config.js', path.join(directory, 'stryker.real.js'));
  writeFileSync(
    path.join(directory, 'stryker.config.js'),
    `import real from './stryker.real.js'; export default { ...real, concurrency: 2 };`,
  );
  symlinkSync(path.resolve('node_modules'), path.join(directory, 'node_modules'));
  writeFileSync(path.join(directory, '.gitignore'), 'node_modules\nreports\n.stryker-tmp\n');
  write(directory, files);
  return directory;
}

function write(directory: string, files: Files): void {
  for (const [name, content] of Object.entries(files)) {
    const file = path.join(directory, name);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
}

/** Makes what's there now the `main` this branch started from. */
function commitAsMain(directory: string): void {
  const git = (...args: string[]) => execFileSync('git', args, { cwd: directory, stdio: 'ignore' });
  git('init', '-b', 'main');
  git('add', '.');
  git('-c', 'user.name=test', '-c', 'user.email=test@example.com', 'commit', '-m', 'start');
}

async function prove(directory: string, ...args: string[]) {
  const { code, output } = await new Promise<{ code: number; output: string }>((resolve) => {
    execFile(
      process.execPath,
      ['tools/prove/cli.ts', ...args],
      { cwd: directory },
      (error, stdout, stderr) => {
        resolve({ code: error ? Number(error.code) : 0, output: stdout + stderr });
      },
    );
  });
  const named = [...output.matchAll(/caught no break: "(.+?)"/g)].map(([, name]) => name);
  return { code, output, named };
}

const HAND = `
export interface Hand { cards: number[] }
export function deal(first: number, second: number): Hand {
  return { cards: [first, second] };
}
export function total(hand: Hand): number {
  let sum = 0;
  for (const card of hand.cards) sum += card;
  return sum;
}
`;

const USEFUL = `
import { expect, test } from 'vitest';
import { deal, total } from './hand.ts';
test('adds the cards', () => { expect(total(deal(10, 6))).toBe(16); });
`;

describe.concurrent('npm run prove:all', { timeout: 60_000 }, () => {
  test('names every test that catches nothing, and no others', async ({ expect }) => {
    const directory = project({
      'src/engine/hand.ts': HAND,
      'src/engine/hand.test.ts': `
        import { beforeEach, describe, expect, test } from 'vitest';
        import { deal, total, type Hand } from './hand.ts';
        describe('with a hand', () => {
          let hand: Hand;
          let first: number;
          beforeEach(() => { hand = deal(10, 6); first = hand.cards[0]!.valueOf(); });
          test('useful', () => { expect(total(hand)).toBe(16); });
          test('hides behind setup that crashes', () => { expect(true).toBe(true); });
          test('runs the code and checks nothing', () => { total(deal(first, 1)); expect(1).toBe(1); });
        });
        test('useful alone', () => { expect(deal(2, 3).cards).toEqual([2, 3]); });
      `,
      'src/heat/lonely.test.ts': `
        import { expect, test } from 'vitest';
        test('touches no core code', () => { expect(true).toBe(true); });
      `,
    });
    const { code, named, output } = await prove(directory, '--all');
    expect(named, output).toEqual([
      'with a hand > hides behind setup that crashes',
      'with a hand > runs the code and checks nothing',
      'touches no core code',
    ]);
    expect(code).toBe(1);
  });

  test('passes when every test catches something', async ({ expect }) => {
    const directory = project({ 'src/engine/hand.ts': HAND, 'src/engine/hand.test.ts': USEFUL });
    const { code, output } = await prove(directory, '--all');
    expect(output).toContain('PROVED: all 1 tests on trial caught at least one break.');
    expect(code).toBe(0);
  });

  test('refuses two tests with one name, since one can hide the other', async ({ expect }) => {
    const directory = project({
      'src/engine/hand.ts': HAND,
      'src/engine/hand.test.ts': `${USEFUL}
        test('adds the cards', () => { expect(true).toBe(true); });`,
    });
    const { code, output } = await prove(directory, '--all');
    expect(output).toContain('are both named "adds the cards"');
    expect(code).toBe(1);
  });

  test('says so when a test already fails', async ({ expect }) => {
    const directory = project({
      'src/engine/hand.ts': HAND,
      'src/engine/hand.test.ts': USEFUL.replace('toBe(16)', 'toBe(17)'),
    });
    const { code, output } = await prove(directory, '--all');
    expect(output).toContain('Some of these tests already fail');
    expect(output).not.toContain('PROVED');
    expect(code).toBe(1);
  });
});

describe.concurrent('npm run prove', { timeout: 60_000 }, () => {
  test('puts only changed tests, and tests of changed code, on trial', async ({ expect }) => {
    const directory = project({
      'src/engine/hand.ts': HAND,
      'src/engine/hand.test.ts': USEFUL,
      'src/heat/old.test.ts': `
        import { expect, test } from 'vitest';
        test('hollow, but already on main', () => { expect(true).toBe(true); });
      `,
      'src/heat/new.test.ts': '',
    });
    commitAsMain(directory);
    write(directory, {
      'src/engine/hand.ts': `${HAND}\nexport const LIMIT = 21;\n`,
      'src/heat/new.test.ts': `
        import { expect, test } from 'vitest';
        test('hollow and new', () => { expect(true).toBe(true); });
      `,
    });
    const { code, named, output } = await prove(directory);
    expect(output).toContain('On trial: src/engine/hand.test.ts, src/heat/new.test.ts');
    expect(named, output).toEqual(['hollow and new']);
    expect(code).toBe(1);
  });

  test('looks deeper before naming a test whose own imports hold nothing to break', async ({
    expect,
  }) => {
    const directory = project({ 'src/engine/hand.ts': HAND });
    commitAsMain(directory);
    write(directory, {
      'src/engine/index.ts': `export * from './hand.ts';`,
      'src/engine/hand.test.ts': USEFUL.replace('./hand.ts', './index.ts'),
    });
    const { code, output } = await prove(directory);
    expect(output).toContain('Also breaking: src/engine/hand.ts');
    expect(output).toContain('PROVED');
    expect(code).toBe(0);
  });

  test('says which changed code has no tests at all', async ({ expect }) => {
    const directory = project({});
    commitAsMain(directory);
    write(directory, { 'src/engine/hand.ts': HAND });
    const { code, output } = await prove(directory);
    expect(output).toContain('NO TESTS: nothing tests src/engine/hand.ts');
    expect(code).toBe(0);
  });

  test('says so when no core code changed', async ({ expect }) => {
    const directory = project({ 'src/engine/hand.ts': HAND });
    commitAsMain(directory);
    write(directory, { 'src/ui/screen.ts': 'export {};' });
    const { code, output } = await prove(directory);
    expect(output).toContain('nothing to prove');
    expect(code).toBe(0);
  });
});

describe.concurrent('a proof in parts', { timeout: 120_000 }, () => {
  const TRAY = `export function height(cards: number): number { return cards * 2; }`;
  /** Two files to break, so that each half of the work has one. */
  const TWO: Files = {
    'src/engine/hand.ts': HAND,
    'src/engine/hand.test.ts': USEFUL,
    'src/heat/tray.ts': TRAY,
    'src/heat/tray.test.ts': `
      import { expect, test } from 'vitest';
      import { height } from './tray.ts';
      test('grows with the cards', () => { expect(height(3)).toBe(6); });
    `,
  };
  const HOLLOW = `
    import { expect, test } from 'vitest';
    test('checks nothing', () => { expect(true).toBe(true); });
  `;

  test('breaks everything once, and gives the verdict of the whole proof', async ({ expect }) => {
    const directory = project({ ...TWO, 'src/heat/hollow.test.ts': HOLLOW });
    const halves = [
      await prove(directory, '--all', '--part', '1/2'),
      await prove(directory, '--all', '--part', '2/2'),
    ];
    // A part can't tell whether a test is any good, so it doesn't say.
    expect(halves.map(({ code, named }) => [code, named])).toEqual([
      [0, []],
      [0, []],
    ]);
    const broke = halves.map(({ output }) => /Breaking: (.*)/.exec(output)?.[1]).sort();
    expect(broke).toEqual(['src/engine/hand.ts', 'src/heat/tray.ts']);
    const together = await prove(directory, '--all', '--join');
    expect(together.named, together.output).toEqual(['checks nothing']);
    expect(together.output).toMatch(/✓ caught \d+: grows with the cards/);
    expect(together.code).toBe(1);

    const whole = await prove(directory, '--all');
    const verdictOf = (output: string) => output.slice(output.indexOf('\nsrc/engine/hand.test.ts'));
    expect(verdictOf(together.output)).toBe(verdictOf(whole.output));
  });

  test('passes when every test catches something in one of the parts', async ({ expect }) => {
    const directory = project(TWO);
    await prove(directory, '--all', '--part', '1/2');
    await prove(directory, '--all', '--part', '2/2');
    const { code, output } = await prove(directory, '--all', '--join');
    expect(output).toContain('PROVED: all 2 tests on trial caught at least one break.');
    expect(code).toBe(0);
  });

  test('looks deeper too, once the parts are together', async ({ expect }) => {
    const directory = project({ 'src/engine/hand.ts': HAND });
    commitAsMain(directory);
    write(directory, {
      'src/engine/index.ts': `export * from './hand.ts';`,
      'src/engine/hand.test.ts': USEFUL.replace('./hand.ts', './index.ts'),
    });
    await prove(directory, '--part', '1/2');
    await prove(directory, '--part', '2/2');
    const { code, output } = await prove(directory, '--join');
    expect(output).toContain('Also breaking: src/engine/hand.ts');
    expect(output).toContain('PROVED');
    expect(code).toBe(0);
  });

  test('fails without all of its parts, and when one was made for other code', async ({
    expect,
  }) => {
    const directory = project(TWO);
    const join = () => prove(directory, '--all', '--join');
    expect((await join()).output).toContain('There are no finished parts');
    await prove(directory, '--all', '--part', '2/2');
    const half = await join();
    expect(half.output).toContain("Part 1 of 2 is missing, or it didn't finish.");
    expect(half.code).toBe(1);
    write(directory, { 'src/heat/tray.ts': TRAY.replace('2', '3') });
    await prove(directory, '--all', '--part', '1/2');
    const mixed = await join();
    expect(mixed.output).toContain('Part 2 was made for other code');
    expect(mixed.output).not.toContain('PROVED: all');
    expect(mixed.code).toBe(1);
  });
});

test('work is dealt out evenly, and every file goes to exactly one part', () => {
  const weights: Record<string, number> = { a: 9, b: 5, c: 4, d: 3, e: 3, f: 0 };
  const files = Object.keys(weights);
  const dealt = deal(files, 3, (file) => weights[file]!);
  expect(dealt.flat().sort()).toEqual(files);
  const heavy = dealt.map((part) => part.reduce((sum, file) => sum + weights[file]!, 0));
  expect(Math.max(...heavy) - Math.min(...heavy)).toBeLessThanOrEqual(2);
  expect(deal(files.toReversed(), 3, (file) => weights[file]!)).toEqual(dealt);
  // More computers than files: some have nothing to do.
  expect(deal(['a'], 3, () => 1).filter((part) => part.length > 0)).toEqual([['a']]);
});

test('a report that stopped at the first failure is refused', () => {
  const report = { config: { disableBail: false }, files: {} };
  expect(() => new Tally([]).add(report, [])).toThrow('stopped at the first failure');
});
