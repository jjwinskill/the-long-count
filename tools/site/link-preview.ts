import type { Plugin } from 'vite';

export const NAME = 'The Long Count';
export const ABOUT = 'Learn to count cards at blackjack, in a noir story set in 1964.';

/**
 * What turns up when somebody sends the link: the name, a sentence, and `public/preview.jpg`. The
 * picture needs its whole address there, so the build is told where it will be served from.
 */
export function linkPreview(origin: string): Plugin {
  let base = '/';
  return {
    name: 'link-preview',
    configResolved: (config) => {
      base = config.base;
    },
    transformIndexHtml: () => {
      const page = new URL(base, origin).href;
      const says = {
        'og:type': 'website',
        'og:site_name': NAME,
        'og:title': NAME,
        'og:description': ABOUT,
        'og:url': page,
        'og:image': `${page}preview.jpg`,
        'og:image:width': '1200',
        'og:image:height': '630',
        'og:image:alt': 'An old dealer and a woman with cards at a table, under one lamp.',
      };
      return [
        { tag: 'meta', attrs: { name: 'description', content: ABOUT }, injectTo: 'head' },
        {
          tag: 'meta',
          attrs: { name: 'twitter:card', content: 'summary_large_image' },
          injectTo: 'head',
        },
        ...Object.entries(says).map(
          ([property, content]) =>
            ({ tag: 'meta', attrs: { property, content }, injectTo: 'head' }) as const,
        ),
      ];
    },
  };
}
