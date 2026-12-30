import type { OutputBundle, OutputChunk } from 'rolldown';
import type { Plugin } from 'vite';

/** What the title needs. `src/main.tsx` asks for them, but only once it has been fetched itself. */
const FIRST = ['src/ui/levels/LevelsPage.tsx', 'src/ui/levels/address.ts'];

/**
 * Names everything that the title needs in the page itself. Otherwise the browser first fetches the
 * page, then the script in it, and only finds out from that what else to fetch: one more trip there
 * and back, which takes long on a phone.
 */
export function firstScreen(): Plugin {
  let base = '/';
  return {
    name: 'first-screen',
    configResolved: (config) => {
      base = config.base;
    },
    transformIndexHtml: {
      order: 'post',
      handler(_, { bundle }) {
        if (!bundle) return [];
        const { scripts, styles } = neededBy(FIRST, bundle);
        return [
          { tag: 'script', children: fetchAhead({ base, scripts, styles }), injectTo: 'head' },
        ];
      },
    },
  };
}

/** The addresses that show something other than the game: `src/main.tsx` has them all. */
export const OTHERS = ['scene', 'lesson', 'sounds', 'about', 'table', 'hands'];

/**
 * A line of script and not a list of links, because the other pages would fetch all of it for
 * nothing. With `crossorigin`, because that's how it's asked for later: without it the browser takes
 * that for another file, and fetches it twice.
 */
function fetchAhead(needed: { base: string; scripts: string[]; styles: string[] }): string {
  const list = JSON.stringify(needed);
  return `{const n=${list},q=new URLSearchParams(location.search);if(!${JSON.stringify(OTHERS)}.some((o)=>q.has(o))){const add=(f,p)=>document.head.append(Object.assign(document.createElement('link'),{crossOrigin:'',href:n.base+f,...p}));n.styles.forEach((f)=>add(f,{rel:'preload',as:'style'}));n.scripts.forEach((f)=>add(f,{rel:'modulepreload'}))}}`;
}

/** The scripts with these files in them, whatever they can't start without, and their styles. */
function neededBy(
  files: readonly string[],
  bundle: OutputBundle,
): { scripts: string[]; styles: string[] } {
  const chunks = Object.values(bundle).filter((one): one is OutputChunk => one.type === 'chunk');
  const scripts = new Set<string>();
  const styles = new Set<string>();
  const add = (name: string) => {
    const chunk = bundle[name];
    if (scripts.has(name) || chunk?.type !== 'chunk') return;
    scripts.add(name);
    for (const style of chunk.viteMetadata?.importedCss ?? []) styles.add(style);
    chunk.imports.forEach(add);
  };
  for (const file of files) {
    const first = chunks.find(({ facadeModuleId }) => facadeModuleId?.endsWith(`/${file}`));
    // It would only be slower without this, and nobody would notice.
    if (!first) throw new Error(`No script in the build begins with ${file}.`);
    add(first.fileName);
  }
  return { scripts: [...scripts], styles: [...styles] };
}
