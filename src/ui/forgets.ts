/**
 * How long this browser keeps what a page has saved. Safari clears it once nobody has come by for a
 * week, and so does every browser on an iPhone or iPad, because they're all built on Safari's engine.
 * A page that was opened from the Home Screen is left out of that, and what it saves is kept apart
 * from Safari's. docs/research/saved-games.md has the source.
 */
export type Keeps = 'for good' | 'for a week' | 'for a week, but for good on the Home Screen';

export function howLongKept(): Keeps {
  if (!navigator.vendor.startsWith('Apple')) return 'for good';
  // Only an iPhone or iPad knows this word, and it's true for a page from the Home Screen.
  const { standalone } = navigator as { standalone?: boolean };
  if (typeof standalone !== 'boolean') return 'for a week';
  return standalone ? 'for good' : 'for a week, but for good on the Home Screen';
}
