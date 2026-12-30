import { isWebGLSupported, isWebGPUSupported, type Renderer, type RendererOptions } from 'pixi.js';

/** What draws the table couldn't be fetched. With a connection it's there the next time. */
export class NotFetched extends Error {}

/**
 * Whatever this browser can draw the table with, ready to draw. PixiJS has a function for this, which
 * picks in the same order. But it throws the same kind of error when its code can't be fetched and
 * when the browser has nothing to draw on, and only one of those has to do with the connection.
 */
export async function openRenderer(options: Partial<RendererOptions>): Promise<Renderer> {
  const OneOfThem = await fetchRenderer().catch((error: unknown) => {
    throw new NotFetched('What draws the table couldn’t be fetched.', { cause: error });
  });
  const renderer = new OneOfThem();
  await renderer.init(options);
  return renderer;
}

/** With the graphics chip if there's one to be had, and without it if not. Each is big, so only one is fetched. */
async function fetchRenderer(): Promise<new () => Renderer> {
  if (isWebGLSupported()) return (await import('./webgl.ts')).WebGLRenderer;
  if (await isWebGPUSupported()) return (await import('./webgpu.ts')).WebGPURenderer;
  return (await import('./canvas.ts')).CanvasRenderer;
}
