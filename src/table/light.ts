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

/** The lamp's color at a brightness: warm where it's bright, and duller toward the dark. */
export function lampColor(bright: number): [red: number, green: number, blue: number] {
  return [
    Math.round(255 * Math.min(1, bright * 1.01)),
    Math.round(255 * bright * 0.985),
    Math.round(255 * bright * (0.9 + 0.05 * bright)),
  ];
}
