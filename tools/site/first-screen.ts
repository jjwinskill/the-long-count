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
        const link = (attrs: Record<string, string>) =>
          ({ tag: 'link', attrs, injectTo: 'head' }) as const;
        return [
          ...styles.map((file) => link({ rel: 'preload', as: 'style', href: base + file })),
          ...scripts.map((file) =>
            link({ rel: 'modulepreload', crossorigin: '', href: base + file }),
          ),
        ];
      },
    },
  };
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
