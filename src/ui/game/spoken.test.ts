import { describe, expect, test } from 'vitest';
import { act } from '../../engine/act.ts';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS } from '../../engine/rules.ts';
import { ranksIn, stackedShoe } from '../../engine/testing/stacked.ts';
import { openTable } from '../../engine/table.ts';
import type { Action } from '../../engine/why-not.ts';
import { nothingShown, show } from '../../table/shown.ts';
import { Announcer, yourHand } from './spoken.ts';

/** Everything that's said about one hand, with the player in seat 2 and maybe someone in seat 1. */
function said(
  ranks: string,
  plays: ('hit' | 'stand' | 'double' | 'split' | 'insure')[],
  { rules = LAS_VEGAS, company = false } = {},
) {
  const table = openTable(rules, dollars(5));
  const events: TableEvent[] = [];
  const go = (action: Action) => {
    const refusal = act(table, action, events);
    if (refusal) throw new Error(`${action.type}: ${refusal}`);
  };
  go({ type: 'shuffle', shoe: stackedShoe(rules.decks, ranksIn(`9 ${ranks}`)) });
  for (const seat of company ? [1, 2] : [2]) {
    go({ type: 'sit', seat, cash: dollars(1_000) });
    go({ type: 'bet', seat, bet: dollars(25) });
  }
  const shown = nothingShown();
  const announcer = new Announcer(2);
  const hear = () => {
    for (const event of events.splice(0)) {
      show(shown, event);
      announcer.hear(event, shown);
    }
    return announcer.take();
  };
  const before = hear();
  go({ type: 'deal' });
  const heard = [hear()];
  const hands: string[] = [];
  for (const play of plays) {
    const { seat } = table.turn!;
    if (seat === 2) hands.push(yourHand(shown));
    go(play === 'insure' ? { type: 'insure', seat, take: true } : { type: play, seat });
    heard.push(hear());
  }
  return { before, heard, hands };
}

describe('what a screen reader says', () => {
  test('is every card in the order it lands, and never what is face down', () => {
    // Seat 1 has 10 5, the player A 6, the dealer 9 and a face-down king.
    const { heard, before } = said('10 A 9 5 6 K 2 3', ['stand', 'hit', 'stand'], {
      company: true,
    });
    expect(before).toBe('The dealer shuffles. The count starts again. Bet: $25.');
    expect(heard).toEqual([
      'Seat 2: 10. You: ace. Dealer: 9. Seat 2: 5. You: 6. Dealer: a face-down card.',
      '',
      'You: 2.',
      'The dealer turns over a king. Push, 19 each. Your bet comes back.',
    ]);
  });

  test('says how the hand came out, with both totals where they decided it', () => {
    const last = (ranks: string, ...plays: ('hit' | 'stand')[]) =>
      said(ranks, plays).heard.at(-1)!.split('. ').slice(1).join('. ');
    expect(last('10 10 9 8', 'stand')).toBe('You win $25, 19 against 18.');
    expect(last('10 10 7 8', 'stand')).toBe('You lose $25, 17 against 18.');
    expect(last('10 10 6 8 K', 'hit')).toBe(
      'Bust with 26. You lose $25. The dealer turns over an 8.',
    );
    expect(last('10 10 9 6 K', 'stand')).toBe(
      'Dealer: king. The dealer busts with 26. You win $25.',
    );
    expect(said('A 9 K 8', []).heard[0]).toContain('Blackjack! You win $37.50.');
  });

  test('says which hand it is about after a split, and what a double adds', () => {
    const { heard, hands } = said('8 6 8 10 3 10 K 5', ['split', 'double', 'stand']);
    expect(heard.slice(1)).toEqual([
      'You, hand 1: split. You, hand 1: 3.',
      'You, hand 1: double. You, hand 1: 10. You, hand 2: king.',
      'The dealer turns over a 10. Dealer: 5. Hand 1: Push, 21 each. Your bet comes back. Hand 2: You lose $25, 18 against 21.',
    ]);
    expect(hands).toEqual(['You have 16.', 'Hand 1 of 2: 11.', 'Hand 2 of 2: 18.']);
  });

  test('says soft for a hand that an ace keeps from busting, and what insurance paid', () => {
    const { heard, hands } = said('A A 6 K', ['insure']);
    expect(hands).toEqual(['You have soft 17.']);
    expect(heard.at(-1)).toBe(
      'The dealer turns over a king. You win $25 on insurance. You lose $25, 17 against 21.',
    );
  });

  test('says when the last hand has come, and when the count starts from the cards on the table', () => {
    // One deck, dealt to its very end: whatever is left can't finish the round.
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 0.05 };
    expect(said('10 9 8 7', [], { rules }).heard[0]).toContain(
      'The cut card is out, so this is the last hand before the shuffle.',
    );
    const announcer = new Announcer(2);
    const faceUp = stackedShoe(1, ranksIn('10 5'));
    announcer.hear({ type: 'shuffled', cards: 20, cutAfter: 0, faceUp }, nothingShown());
    expect(announcer.take()).toContain('starts again from the cards on the table');
  });

  test('says that a bet is taken back, and nothing about what the others bet', () => {
    const announcer = new Announcer(2);
    const shown = nothingShown();
    announcer.hear({ type: 'bet-placed', seat: 2, bet: dollars(25), cash: 0 }, shown);
    announcer.hear({ type: 'bet-placed', seat: 1, bet: dollars(100), cash: 0 }, shown);
    announcer.hear({ type: 'bet-placed', seat: 2, bet: 0, cash: 0 }, shown);
    expect(announcer.take()).toBe('Bet: $25. No bet.');
  });

  test('calls every card by its name, with the right little word before it', () => {
    const turnsOver = (rank: string) => {
      const [card] = stackedShoe(1, ranksIn(rank));
      const announcer = new Announcer(2);
      announcer.hear({ type: 'dealer-turned-over', card: card! }, nothingShown());
      return announcer.take();
    };
    expect(['A', '8', 'J', 'Q', 'K', '7'].map(turnsOver)).toEqual([
      'The dealer turns over an ace.',
      'The dealer turns over an 8.',
      'The dealer turns over a jack.',
      'The dealer turns over a queen.',
      'The dealer turns over a king.',
      'The dealer turns over a 7.',
    ]);
  });

  test('is said once', () => {
    const announcer = new Announcer(2);
    const [card] = stackedShoe(1, ranksIn('10'));
    const shown = nothingShown();
    announcer.hear({ type: 'dealer-dealt', card: card! }, shown);
    expect([announcer.take(), announcer.take()]).toEqual(['Dealer: 10.', '']);
  });
});
