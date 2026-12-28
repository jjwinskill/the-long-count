import type { Layout } from './layout.ts';

/**
 * How bright it is at a place on the table, from 0 to 1. One lamp hangs low over the middle, so
 * cards and chips near the rail are darker than the ones in front of the dealer.
 */
export function brightness({ width, height, name }: Layout, x: number, y: number): number {
  const across = (x - width / 2) / (width * 0.56);
  const down = (y - height * (name === 'phone' ? 0.44 : 0.4)) / (height * 0.74);
  const away = Math.min(1.3, Math.hypot(across, down));
  return Math.max(0.3, 1 - 0.42 * away * away);
}

/** The lamp's color at a brightness from 0 to 1: warm, and more so toward the dark. */
export function lampColor(brightness: number): [red: number, green: number, blue: number] {
  const bright = Math.min(1, Math.max(0, brightness));
  const share = (most: number, less: number) =>
    Math.round(most * bright * (1 - less * (1 - bright)));
  return [share(255, 0), share(251, 0.08), share(240, 0.25)];
}
