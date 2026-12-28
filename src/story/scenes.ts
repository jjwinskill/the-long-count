/// <reference types="vite/client" />
import { readScene, type Scene } from './read.ts';

/**
 * Every scene in the game, by name. A file in `scenes/` is a scene, and its name is the scene's:
 * there's no list to add it to, so none can be left out of the checks either.
 */
export const SCENES: ReadonlyMap<string, Scene> = new Map(
  Object.entries(
    import.meta.glob<unknown>('./scenes/*.ts', { eager: true, import: 'default' }),
  ).map(([file, script]) => {
    const id = file.slice('./scenes/'.length, -'.ts'.length);
    return [id, readScene(id, script)];
  }),
);
