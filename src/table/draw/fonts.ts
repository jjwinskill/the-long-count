import labels from '@fontsource/barlow-condensed/files/barlow-condensed-latin-600-normal.woff2?url';
import print from '@fontsource/besley/files/besley-latin-700-normal.woff2?url';

/** On the cards and printed on the felt. Its license and authors are in docs/font-credits.md. */
export const PRINT = 'Besley';
/** On totals and bets, where there's little room. */
export const LABELS = 'Barlow Condensed';

/**
 * Loads both typefaces from the game's own address. Drawing waits for this, because a canvas
 * can't redraw itself when a typeface turns up late. Without them the table still works, with
 * whatever the computer has.
 */
export async function loadFonts(): Promise<void> {
  const faces = [
    new FontFace(PRINT, `url(${print})`, { weight: '700' }),
    new FontFace(LABELS, `url(${labels})`, { weight: '600' }),
  ];
  await Promise.all(
    faces.map(async (face) => {
      try {
        document.fonts.add(await face.load());
      } catch (error) {
        console.warn(`The typeface ${face.family} didn't load.`, error);
      }
    }),
  );
}

export function font(family: typeof PRINT | typeof LABELS, size: number): string {
  return family === PRINT
    ? `700 ${size}px ${PRINT}, serif`
    : `600 ${size}px '${LABELS}', sans-serif`;
}
