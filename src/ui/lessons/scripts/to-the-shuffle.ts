import type { LessonScript } from '../script.ts';

export default {
  title: 'To the shuffle',
  kitchen: 'matchsticks',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 9', dealer: '6 5', plays: ['stand'], next: '6' },
      say: 'Tonight you count right up to the shuffle. What’s the count so far?',
      ask: 'count',
      wrong: 'Three low cards, one high one. That’s three up and one down.',
      then: 'Plus 2. Those cards are gone till I shuffle, so keep the count.',
      source: ['the-running-count', 'why-low-cards-leaving-helps'],
    },
    {
      part: 'show',
      deal: { sameDeck: true, other: 'J 7', hand: 'Q 8', dealer: '9 K', plays: ['stand'] },
      say: 'Same deck, so don’t start over. What’s the count?',
      ask: 'count',
      wrong: 'You had plus 2 before this hand. Go on from there.',
      then: 'Minus 1. It doesn’t matter who got the cards.',
      source: 'the-running-count',
    },
    {
      part: 'try',
      shuffles: true,
      say: 'Now I’ve shuffled. What’s the count?',
      ask: 'count',
      wrong: 'Every card is back in the deck. So it’s like the first hand again.',
      then: 'Zero, so start again. Have your number ready before every shuffle.',
      source: 'the-running-count',
    },
  ],
} satisfies LessonScript;
