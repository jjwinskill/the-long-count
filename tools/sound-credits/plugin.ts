import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { creditsIn } from './credits.ts';

const PAGE = 'docs/audio-credits.md';
const NAME = 'virtual:sound-credits';

/**
 * Sends the credits out with the recordings, as their licenses ask, and hands them to the page at
 * `?sounds`. Both come from docs/audio-credits.md, so there's only one place to write them.
 */
export function soundCredits(): Plugin {
  return {
    name: 'sound-credits',
    resolveId: (id) => (id === NAME ? `\0${NAME}` : null),
    load(id) {
      if (id !== `\0${NAME}`) return null;
      this.addWatchFile(PAGE);
      return `export default ${JSON.stringify(creditsIn(readFileSync(PAGE, 'utf8')))}`;
    },
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'sounds/credits.md',
        source: readFileSync(PAGE, 'utf8'),
      });
    },
  };
}
