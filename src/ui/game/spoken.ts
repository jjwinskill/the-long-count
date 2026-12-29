import { isSoft, total } from '../../engine/hand.ts';
import type { Card, Rank } from '../../engine/card.ts';
import type { Result, TableEvent } from '../../engine/events.ts';
import type { Shown, ShownCard } from '../../table/shown.ts';
import type { Money } from '../../progress/levels.ts';
import { amountText } from '../../table/words.ts';

/**
 * Puts what happens at the table into words, for a screen reader. It hears each event once it's
 * on the screen and never before, and everything is said once. Suits are left out, because they
 * don't matter and a card can land every 0.6 seconds.
 */
export class Announcer {
  readonly #player: number;
  readonly #money: Money;
  #parts: string[] = [];
  #asides: string[] = [];

  /** `player` is the seat that's called "you". */
  constructor(player: number, money: Money = 'dollars') {
    this.#player = player;
    this.#money = money;
  }

  /** `shown` is what's on the screen now that this has happened. */
  hear(event: TableEvent, shown: Shown): void {
    const said = this.#wordsFor(event, shown);
    if (said) this.#parts.push(said);
  }

  add(said: string): void {
    this.#parts.push(said);
  }

  /** Something that isn't about the game. It waits until everything that is has been said. */
  aside(said: string): void {
    this.#asides.push(said);
  }

  /** Takes back something that hasn't been said yet, because it isn't true any more. */
  forget(said: readonly string[]): void {
    this.#parts = this.#parts.filter((part) => !said.includes(part));
  }

  /** Everything since last time. */
  take(): string {
    const said = [...this.#parts, ...this.#asides].join(' ');
    this.#parts = [];
    this.#asides = [];
    return said;
  }

  #wordsFor(event: TableEvent, shown: Shown): string | null {
    switch (event.type) {
      case 'card-dealt':
        return `${this.#who(event, shown)}: ${rankWord(event.card.rank)}.`;
      case 'dealer-dealt':
        return `Dealer: ${rankWord(event.card.rank)}.`;
      case 'dealer-dealt-face-down':
        return 'Dealer: a face-down card.';
      case 'dealer-turned-over':
        return `The dealer turns over ${article(event.card.rank)} ${rankWord(event.card.rank)}.`;
      case 'played':
        if (event.play !== 'double' && event.play !== 'split') return null;
        return `${this.#who(event, shown)}: ${event.play}.`;
      case 'bet-placed':
        if (event.seat !== this.#player) return null;
        return event.bet > 0 ? `Bet: ${amountText(event.bet, this.#money)}.` : 'No bet.';
      case 'insurance-settled':
        if (event.seat !== this.#player) return null;
        return `${youWon(event.net, this.#money)} on insurance.`;
      case 'settled': {
        if (event.seat !== this.#player) return null;
        const { hands } = shown.seats[event.seat]!;
        const cards = hands[event.hand]!.cards;
        const which = hands.length > 1 ? `Hand ${event.hand + 1}: ` : '';
        const won = youWon(event.net, this.#money);
        return which + howItCameOut(event.result, won, cards, shown.dealer);
      }
      case 'cut-card-out':
        return 'The cut card is out, so this is the last hand before the shuffle.';
      case 'shuffled':
        return event.faceUp.length > 0
          ? 'The shoe is empty. The dealer shuffles the used cards, and the count starts again from the cards on the table.'
          : 'The dealer shuffles. The count starts again.';
      default:
        return null;
    }
  }

  #who({ seat, hand }: { seat: number; hand: number }, shown: Shown): string {
    const who = seat === this.#player ? 'You' : `Seat ${seat + 1}`;
    return (shown.seats[seat]?.hands.length ?? 1) > 1 ? `${who}, hand ${hand + 1}` : who;
  }
}

/** What the player has to decide on: "You have 16." */
export function yourHand(shown: Shown): string {
  const { seat, hand } = shown.turn!;
  const { hands } = shown.seats[seat]!;
  const cards = faces(hands[hand]!.cards);
  const which = hands.length > 1 ? `Hand ${hand + 1} of ${hands.length}: ` : 'You have ';
  return `${which}${isSoft(cards) ? 'soft ' : ''}${total(cards)}.`;
}

function howItCameOut(
  result: Result,
  won: string,
  cards: readonly ShownCard[],
  dealer: readonly ShownCard[],
): string {
  const [yours, theirs] = [total(faces(cards)), total(faces(dealer))];
  switch (result) {
    case 'blackjack':
      return `Blackjack! ${won}.`;
    case 'bust':
      return `Bust with ${yours}. ${won}.`;
    case 'push':
      return `Push, ${yours} each. Your bet comes back.`;
    case 'win':
    case 'lose':
      if (theirs > 21) return `The dealer busts with ${theirs}. ${won}.`;
      return `${won}, ${yours} against ${theirs}.`;
  }
}

function youWon(net: number, money: Money): string {
  return `You ${net > 0 ? 'win' : 'lose'} ${amountText(Math.abs(net), money)}`;
}

function faces(cards: readonly ShownCard[]): Card[] {
  return cards.flatMap(({ card }) => card ?? []);
}

function rankWord(rank: Rank): string {
  const words: Partial<Record<Rank, string>> = { J: 'jack', Q: 'queen', K: 'king', A: 'ace' };
  return words[rank] ?? rank;
}

function article(rank: Rank): string {
  return rank === 'A' || rank === '8' ? 'an' : 'a';
}
