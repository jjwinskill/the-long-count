/**
 * Whether this browser clears what a page has saved once nobody has come by for a week. Safari does,
 * and so does every browser on an iPhone or iPad, because they're all built on Safari's engine.
 * docs/research/saved-games.md has the source.
 */
export function forgetsAfterAWeek(): boolean {
  return navigator.vendor.startsWith('Apple');
}
