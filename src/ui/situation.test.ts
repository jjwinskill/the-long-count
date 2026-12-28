import { describe, expect, test } from 'vitest';
import { describe as inWords } from '../table/describe.ts';
import { show, shownFrom } from '../table/shown.ts';
import { situationFrom } from './situation.ts';

/** What's on the screen once a situation has been dealt. */
function dealt(search: string): string[] {
  const { before, events } = situationFrom(search)!;
  const shown = shownFrom(before);
  for (const event of events) show(shown, event);
  return inWords(shown);
}

describe('a situation asked for in the address', () => {
  test('is dealt exactly as asked, with empty seats left empty', () => {
    const lines = dealt(
      '?town=las-vegas&hands=Ah 6s,,8d 8s&dealer=6c 10h&next=5d 3c 9h&plays=hit,stand,split&bets=5,,200',
    );
    expect(lines).toEqual([
      'Dealer: 6 of clubs, a face-down card',
      'Seat 1: ace of hearts, 6 of spades, 5 of diamonds; 12; bet $5',
      'Seat 3, hand 1: 8 of diamonds, 3 of clubs; 11, to play; bet $200',
      'Seat 3, hand 2: 8 of spades; bet $200',
    ]);
  });

  test('starts with as many cards in the tray as asked', () => {
    const { before, rules } = situationFrom('?hands=10 6&decks=6&discards=156')!;
    expect(rules.decks).toBe(6);
    expect(before).toMatchObject({ discards: 156, cardsLeft: 156 });
  });

  test('says what is wrong when it cannot be dealt', () => {
    expect(() => situationFrom('?hands=10 1')).toThrow('"1" isn\'t a card');
    expect(() => situationFrom('?hands=Ah Ah&decks=1')).toThrow('many of Ah');
    expect(() => situationFrom('?hands=10 6&plays=split')).toThrow('not-a-pair');
    expect(() => situationFrom('?hands=10 6&town=paris')).toThrow('"paris"');
  });

  test('is not there when the address does not ask for one', () => {
    expect(situationFrom('?pace=slow')).toBeNull();
  });
});
