import { execFile } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { afterAll, describe, expect, test } from 'vitest';

const run = promisify(execFile);
const out = mkdtempSync(path.join(tmpdir(), 'site-'));
afterAll(() => {
  rmSync(out, { recursive: true, force: true });
});

// It has a folder of its own, so it can skip Vite's lock and run while another build does.
function build(basePath: string) {
  return run(
    process.execPath,
    ['node_modules/vite/bin/vite.js', 'build', '--outDir', out, '--emptyOutDir', '--bypass-lock'],
    { env: { ...process.env, NODE_ENV: 'production', BASE_PATH: basePath } },
  );
}

describe('BASE_PATH', { timeout: 30_000 }, () => {
  test('moves every file the page loads to another address', async () => {
    await build('/skill/the-long-count/');
    const page = readFileSync(path.join(out, 'index.html'), 'utf8');
    const loaded = [...page.matchAll(/(?:src|href)="(\/[^"]*)"/g)].map(([, address]) => address);
    expect(loaded.length).toBeGreaterThan(0);
    expect(loaded.filter((address) => !address?.startsWith('/skill/the-long-count/'))).toEqual([]);
  });

  test('is refused without its slashes, instead of building a page that loads nothing', async () => {
    await expect(build('skill/the-long-count')).rejects.toThrow('must start and end with a slash');
  });
});
