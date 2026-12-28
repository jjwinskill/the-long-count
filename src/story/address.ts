import type { Bookmark } from './reader.ts';

/**
 * Which of the story's screens an address asks for, as in `?scene=opening&at=2.3&name=Sam`. It's
 * how the story is looked at until the levels join it to the table.
 */
export interface Address {
  /** `list`, `title`, `name`, `outlines`, `people`, `places`, `place-reno` and so on, or a scene. */
  screen: string;
  name: string | null;
  /** From `at`: which picture and which step, counted from 1. */
  at: Omit<Bookmark, 'scene'> | null;
  reduceMotion: boolean | null;
}

export function readAddress(search: string): Address {
  const asked = new URLSearchParams(search);
  const motion = asked.get('motion');
  return {
    screen: asked.get('scene') || 'list',
    name: asked.get('name'),
    at: readAt(asked.get('at')),
    reduceMotion: motion === 'reduced' ? true : motion === 'full' ? false : null,
  };
}

/** The same address, at another screen or another line. */
export function writeAddress(search: string, screen: string, bookmark?: Bookmark | null): string {
  const asked = new URLSearchParams(search);
  asked.set('scene', screen);
  asked.delete('at');
  if (bookmark) asked.set('at', writeAt(bookmark));
  return `?${asked.toString()}`;
}

export function writeAt({ panel, step, after }: Omit<Bookmark, 'scene'>): string {
  const parts = after ? [panel, step, after.reply, after.line] : [panel, step];
  return parts.map((part) => part + 1).join('.');
}

export function readAt(text: string | null): Omit<Bookmark, 'scene'> | null {
  if (!text || !/^\d+\.\d+(\.\d+\.\d+)?$/.test(text)) return null;
  const [panel, step, reply, line] = text.split('.').map((part) => Number(part) - 1);
  return {
    panel: panel!,
    step: step!,
    ...(reply !== undefined && line !== undefined && { after: { reply, line } }),
  };
}
