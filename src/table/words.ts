import { isSoft, total } from '../engine/hand.ts';
import type { Card } from '../engine/card.ts';
import type { Result } from '../engine/events.ts';
import type { Cents } from '../engine/money.ts';
import type { Money } from '../progress/levels.ts';
import type { ShownCard, ShownHand } from './shown.ts';

/** Whole dollars without cents: $25, $7.50, $12,500. Matchsticks are only their number: 25, 7.5. */
export function moneyText(amount: Cents, money: Money = 'dollars'): string {
  const [sign, half] = money === 'dollars' ? ['$', 2] : ['', 1];
  const digits = amount % 100 === 0 ? 0 : half;
  const text = (Math.abs(amount) / 100).toLocaleString('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  return `${amount < 0 ? '−' : ''}${sign}${text}`;
}

/** The same in a sentence, where a number alone wouldn't say of what. */
export function amountText(amount: Cents, money: Money = 'dollars'): string {
  const text = moneyText(amount, money);
  if (money === 'dollars') return text;
  return `${text} ${Math.abs(amount) === 100 ? 'matchstick' : 'matchsticks'}`;
}

/** A count with its sign, and a proper minus: +3, 0, −2. */
export function signed(count: number): string {
  return count > 0 ? `+${count}` : count < 0 ? `−${-count}` : '0';
}

const RESULTS: Readonly<Record<Result, string>> = {
  blackjack: 'Blackjack',
  win: 'Win',
  push: 'Push',
  lose: 'Lose',
  bust: 'Bust',
};

/** What a hand adds up to, and how it came out. Nothing until it has two cards. */
export function handText({ cards, finished, result }: ShownHand): string {
  const faces = faceUp(cards);
  if (result === 'blackjack') return RESULTS.blackjack;
  if (result) return `${total(faces)} ${RESULTS[result]}`;
  if (faces.length < 2) return '';
  return totalText(faces, finished);
}

/** What the dealer has, once the face-down card has been turned over. */
export function dealerText(cards: readonly ShownCard[]): string {
  const faces = faceUp(cards);
  if (faces.length < 2) return '';
  const sum = total(faces);
  if (sum > 21) return `${sum} Bust`;
  return faces.length === 2 && sum === 21 ? RESULTS.blackjack : String(sum);
}

/**
 * What was bet, or once it's settled, what that came to. A doubled bet lies in two piles, so where
 * there's room for those it's written that way too.
 */
export function betText(
  { bet, doubled, result, net }: ShownHand,
  inPiles = false,
  money: Money = 'dollars',
): string {
  if (result === null || net === 0) {
    return doubled && inPiles ? `2 × ${moneyText(bet / 2, money)}` : moneyText(bet, money);
  }
  return net > 0 ? `+${moneyText(net, money)}` : moneyText(net, money);
}

/** A soft hand has two totals until its player stands. */
function totalText(cards: readonly Card[], finished: boolean): string {
  const sum = total(cards);
  return isSoft(cards) && sum < 21 && !finished ? `${sum - 10}/${sum}` : String(sum);
}

function faceUp(cards: readonly ShownCard[]): Card[] {
  return cards.flatMap(({ card }) => card ?? []);
}
