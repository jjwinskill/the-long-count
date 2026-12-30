/**
 * Loads the page again, but only when there's something to load it from. Without a connection the
 * browser would put a page of its own in the place of ours. Says whether it could.
 */
export async function tryAgain(): Promise<boolean> {
  try {
    await fetch(location.href, { method: 'HEAD', cache: 'no-store' });
  } catch {
    return false;
  }
  location.reload();
  return true;
}
