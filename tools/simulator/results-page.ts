/**
 * Puts a study's tables into the page of results, between its own two markers, so that no number
 * on the page was ever typed by hand.
 */
export function putInto(page: string, study: string, result: string): string {
  const start = `<!-- ${study} -->`;
  const end = `<!-- end of ${study} -->`;
  const from = page.indexOf(start);
  const to = page.indexOf(end);
  if (from < 0 || to < from + start.length)
    throw new Error(`The page has no place for ${study}: add ${start} and ${end}`);
  return `${page.slice(0, from + start.length)}\n\n${result}\n\n${page.slice(to)}`;
}
