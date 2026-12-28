/**
 * node e2e/smoothness.ts [seconds]
 *
 * Measures how smoothly the table deals at full casino speed: in a real Chrome window, with the
 * graphics chip, in both sizes, and again with the processor slowed down four times as a stand-in
 * for a phone. It isn't a test, because the answer depends on the computer and what else it's doing.
 */
import { chromium, type Browser } from '@playwright/test';
import { build, preview } from 'vite';

const SECONDS = Number(process.argv[2] ?? 10);
const SITE = 'reports/smoothness-site';

/** Five players and as many cards as fit, which takes about 25 seconds to deal and clear away. */
const FULL_TABLE =
  '?town=las-vegas&hands=4s Ah,Qh 7c,8d 8s,Ks 9d,5h 8c&dealer=6c 10h' +
  '&next=3h 8h 8c 3d 2c 5c 9h 4d 2h Ac 5d 3c 10c 7d&clear' +
  '&plays=hit,stand,stand,split,split,split,hit,hit,stand,stand,hit,hit,hit,stand,double,stand,stand';

const SIZES = [
  { name: 'phone, 844 by 390', width: 844, height: 390, sharpness: 3 },
  { name: 'desktop, 1440 by 900', width: 1440, height: 900, sharpness: 2 },
];

process.env.BASE_PATH = '/the-long-count/';
await build({ logLevel: 'warn', build: { outDir: SITE, emptyOutDir: true } });
const server = await preview({ build: { outDir: SITE }, preview: { port: 0 } });
const address = server.resolvedUrls!.local[0]!;
const browser = await chromium.launch({
  channel: 'chrome',
  headless: false,
  // Another window in front of this one must not slow it down.
  args: ['--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'],
});

const results: Record<string, unknown>[] = [];
let chip = '';
for (const slower of [1, 4]) {
  for (const size of SIZES) {
    const { row, renderer } = await measure(browser, size, slower);
    results.push(row);
    chip = renderer;
  }
}
await browser.close();
await server.close();
console.log(`Chrome ${browser.version()}, drawing with ${chip}`);
console.table(results);

async function measure(browser: Browser, size: (typeof SIZES)[number], slower: number) {
  const { name, width, height, sharpness } = size;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: sharpness,
  });
  const page = await context.newPage();
  const tools = await context.newCDPSession(page);
  if (slower > 1) await tools.send('Emulation.setCPUThrottlingRate', { rate: slower });
  // The same cards every time. By the time the first ones are out, everything has been loaded.
  await page.goto(address + FULL_TABLE);
  await page.getByText('Dealer:').waitFor({ state: 'attached', timeout: 60_000 });
  const { frames, work, renderer, sums, cards } = await page.evaluate(async (seconds) => {
    const canvas = document.querySelector('canvas')!;
    const gl = canvas.getContext('webgl2') ?? canvas.getContext('webgl')!;
    const info = gl.getExtension('WEBGL_debug_renderer_info')!;
    // The same sums every time, to show how much slower the processor really is.
    const began = performance.now();
    let sum = 0;
    for (let at = 1; at < 2e7; at++) sum += 1 / at;
    const sums = performance.now() - began + sum * 0;
    // Every card that lands changes what's written beside the table.
    let cards = 0;
    const list = document.querySelector('ul')!;
    const landed = new MutationObserver(() => (cards += 1));
    landed.observe(list, { childList: true, subtree: true, characterData: true });
    const frames: number[] = [];
    const work: number[] = [];
    // The sums held up a frame, which isn't the table's doing. Give it a moment to pass.
    await new Promise((resolve) => setTimeout(resolve, 300));
    const end = performance.now() + seconds * 1000;
    let last = await new Promise<number>(requestAnimationFrame);
    while (last < end) {
      const now = await new Promise<number>((resolve) =>
        requestAnimationFrame((time) => {
          // From the start of the frame until the table has finished its part of it.
          work.push(performance.now() - time);
          resolve(time);
        }),
      );
      frames.push(now - last);
      last = now;
    }
    const renderer = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    return { frames, work, renderer, sums, cards };
  }, SECONDS);
  await context.close();

  const sorted = frames.toSorted((a, b) => a - b);
  const at = (part: number) =>
    sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * part))]!;
  const total = frames.reduce((sum, frame) => sum + frame, 0);
  const worked = work.toSorted((a, b) => a - b);
  return {
    renderer,
    row: {
      window: name,
      processor: slower === 1 ? 'as it is' : `${slower} times slower`,
      'same sums took': Math.round(sums),
      'changes shown': cards,
      'frames a second': round((frames.length / total) * 1000),
      'middle frame': round(at(0.5)),
      '99th of 100': round(at(0.99)),
      'slowest ms': sorted.slice(-5).map(round).reverse().join(', '),
      // A little over a sixtieth of a second, because the clock isn't exact.
      'missed a 60th': `${frames.filter((frame) => frame > 17.5).length} of ${frames.length}`,
      'work, 99th of 100': round(worked[Math.floor(worked.length * 0.99)]!),
    },
  };
}

function round(milliseconds: number): number {
  return Math.round(milliseconds * 10) / 10;
}
