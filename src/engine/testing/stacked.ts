import { decksOf, RANKS, type Card, type Rank } from '../card.ts';

/** Cards from their ranks, as in `cards('A 10 6')`. Every suit is the same, where it can't matter. */
export function cards(ranks: string): Card[] {
  return ranksIn(ranks).map((rank) => ({ rank, suit: '♠' }));
}

/** What an unshuffled set of decks looks like with these ranks moved to the top, in this order. */
export function stackedShoe(decks: number, ranks: readonly Rank[]): Card[] {
  const rest = decksOf(decks);
  const top = ranks.map((rank) => {
    const at = rest.findIndex((card) => card.rank === rank);
    const [card] = at < 0 ? [] : rest.splice(at, 1);
    if (!card) throw new Error(`${decks} decks don't have that many cards of rank ${rank}.`);
    return card;
  });
  return [...top, ...rest];
}

export function ranksIn(text: string): Rank[] {
  return text
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const rank = RANKS.find((known) => known === word);
      if (!rank) throw new Error(`"${word}" isn't a rank.`);
      return rank;
    });
}
