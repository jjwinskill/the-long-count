import { hiLoValue } from '../counting/hi-lo.ts';
import type { Card, Suit } from '../engine/card.ts';
import type { Money } from '../progress/levels.ts';
import type { Shown, ShownCard } from './shown.ts';
import { betText, dealerText, handText, signed } from './words.ts';

const SUIT_WORDS: Readonly<Record<Suit, string>> = {
  '♠': 'spades',
  '♥': 'hearts',
  '♦': 'diamonds',
  '♣': 'clubs',
};

/**
 * What's on the screen in words, one line for the dealer and one for each hand. The table is a
 * picture, so this is how a screen reader, or a test, gets to know what's on it.
 * With `cardValues`, it says what each card counts too, as the picture then does.
 */
export function describe(shown: Shown, cardValues = false, money: Money = 'dollars'): string[] {
  const lines: string[] = [];
  const cardsText = (cards: readonly ShownCard[]) =>
    cards
      .map(({ card }) => {
        if (!card) return 'a face-down card';
        return cardText(card) + (cardValues ? ` (${signed(hiLoValue(card.rank))})` : '');
      })
      .join(', ');
  if (shown.dealer.length > 0) {
    lines.push(sentence('Dealer', cardsText(shown.dealer), dealerText(shown.dealer)));
  }
  shown.seats.forEach((seat, index) => {
    seat?.hands.forEach((hand, place) => {
      const who = `Seat ${index + 1}${seat.hands.length > 1 ? `, hand ${place + 1}` : ''}`;
      const theirs = shown.turn?.seat === index && shown.turn.hand === place;
      const turn = theirs ? (shown.insuring ? 'insurance?' : 'to play') : '';
      const total = [handText(hand), turn].filter(Boolean).join(', ');
      lines.push(sentence(who, cardsText(hand.cards), total, `bet ${betText(hand, false, money)}`));
    });
  });
  return lines;
}

function sentence(who: string, ...parts: string[]): string {
  return `${who}: ${parts.filter(Boolean).join('; ')}`;
}

export function cardText({ rank, suit }: Card): string {
  const names: Partial<Record<Card['rank'], string>> = {
    J: 'jack',
    Q: 'queen',
    K: 'king',
    A: 'ace',
  };
  return `${names[rank] ?? rank} of ${SUIT_WORDS[suit]}`;
}
