import { PUBLISHED_CHARTS } from './published-charts.ts';
import type { Play } from '../../engine/events.ts';
import type { Rules } from '../../engine/rules.ts';

/** One square of a published chart. */
export interface Square {
  kind: 'hard' | 'soft' | 'pair';
  /** The total, or what one card of the pair is worth. */
  value: number;
  /** What the dealer's card is worth. */
  dealer: number;
  /** The code that's printed there. */
  code: string;
}

/** Every square of the published chart for this many decks and this kind of dealer. */
export function publishedChart({ decks, dealerHitsSoft17 }: Rules): Square[] {
  const game = decks === 1 ? '1 deck' : decks === 2 ? '2 decks' : '4 to 8 decks';
  const dealer = dealerHitsSoft17 ? 'hits soft 17' : 'stands on soft 17';
  const rows = PUBLISHED_CHARTS[`${game}, ${dealer}`].trim().split('\n');
  return rows.flatMap((row) => {
    const [label = '', cells = ''] = row.split('|');
    const [kind = '', values = ''] = label.trim().split(' ');
    return valuesOf(values).flatMap((value) =>
      cells
        .trim()
        .split(/ +/)
        .map((code, column) => ({
          kind: kind as Square['kind'],
          value,
          dealer: column + 2,
          code,
        })),
    );
  });
}

/** Rows can stand for several hands: "4-8", "18+", "20-21". Nobody is asked anything at 21. */
function valuesOf(label: string): number[] {
  if (label === 'A,A') return [11];
  if (label.includes(',')) return [Number(label.split(',')[0])];
  const [from, to] = label.split(/[-+]/);
  const last = to === undefined ? from : to || 20;
  return Array.from({ length: 21 }, (_, value) => value).filter(
    (value) => value >= Number(from) && value <= Number(last),
  );
}

/** What a printed code means for a player who has two cards and enough cash, and can't surrender. */
export function meaning(code: string, value: number, rules: Rules): Play {
  const mayDouble = rules.doubleOn === 'any-two-cards' || value === 10 || value === 11;
  switch (code) {
    case 'H':
    case 'Rh':
      return 'hit';
    case 'S':
    case 'Rs':
      return 'stand';
    case 'P':
    case 'Rp':
      return 'split';
    case 'Dh':
      return mayDouble ? 'double' : 'hit';
    case 'Ds':
      return mayDouble ? 'double' : 'stand';
    case 'Ph':
      return rules.doubleAfterSplit ? 'split' : 'hit';
    case 'Ps':
      return rules.doubleAfterSplit ? 'split' : 'stand';
    case 'Pd':
      // The only squares with this are 4-4, which is 8, and never a hard 10 or 11.
      if (rules.doubleAfterSplit) return 'split';
      return rules.doubleOn === 'any-two-cards' ? 'double' : 'hit';
    default:
      throw new Error(`No chart uses the code "${code}".`);
  }
}

/**
 * The one place where the text around a published chart adds to it: at two decks, with a dealer who
 * stands on soft 17, soft 18 against an ace may stand as well as hit. See `chart.ts`.
 */
export function standsOnSoft18(
  { decks, dealerHitsSoft17 }: Rules,
  kind: Square['kind'],
  value: number,
  dealer: number,
): boolean {
  return decks === 2 && !dealerHitsSoft17 && kind === 'soft' && value === 18 && dealer === 11;
}
