import type { Place } from '../../progress/levels.ts';
import type { LessonScript } from '../lessons/script.ts';

/**
 * The quick hand to try after a rule card, by place. It's written like a lesson, and it runs like
 * one, but it only shows what a rule does. The same checks read it.
 */
export const RULE_HANDS: Readonly<Partial<Record<Place, LessonScript>>> = {
  club: {
    title: 'Try a hand',
    who: 'dealer',
    steps: [
      {
        part: null,
        deal: { hand: '10 8', dealer: '6 A', next: '3' },
        say: 'This one’s only for fun. What do you do with your 18?',
        ask: 'play',
        right: 'stand',
        wrong: 'With 18? I’d leave that alone.',
        then: 'Ace and 6 is a soft 17, so I had to hit. I got 20, and you lose.',
        source: ['the-rules-the-lessons-teach', '1-house-edge-with-basic-strategy'],
        teaches: [{ hands: 'hard 18', against: '6', play: 'stand' }],
      },
      {
        part: null,
        say: 'Where a dealer stands on that, your 18 wins. Now you’ve seen why it matters.',
        source: '1-house-edge-with-basic-strategy',
      },
      {
        part: null,
        deal: { hand: 'A K', dealer: '9 7' },
        say: 'Blackjack! That’s $7.50 for your $5.',
        source: 'the-rules-the-lessons-teach',
      },
    ],
  },
  reno: {
    title: 'Try a hand',
    who: 'dealer',
    steps: [
      {
        part: null,
        deal: { hand: '5 4', dealer: '5 10', next: 'K 9' },
        say: 'This one’s only for fun. You’ve got 9, and I’ve got a 5.',
        ask: 'play',
        right: 'hit',
        wrong: 'You can’t bust with one card. Take it.',
        then: 'In some places you’d have doubled that. Here it takes 10 or 11.',
        source: 'when-a-hand-cant-be-doubled-in-reno',
      },
      {
        part: null,
        deal: { hand: 'A 7', dealer: '6 10', next: '9' },
        say: 'And now? You’ve got an ace and a 7.',
        ask: 'play',
        right: 'stand',
        wrong: 'That’s 18 already, and I’m the one with a 6. Leave it.',
        then: 'No doubling with an ace either. With my 6 showing, an 18 stands and a soft 17 takes a card.',
        source: 'when-a-hand-cant-be-doubled-in-reno',
      },
    ],
  },
};
