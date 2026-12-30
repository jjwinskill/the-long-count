import type { LessonScript } from '../script.ts';

export default {
  title: 'Two at a time',
  kitchen: 'matchsticks',
  steps: [
    {
      part: 'why',
      deal: { hand: '5 K', dealer: '6 9' },
      say: 'One card at a time is too slow for a club. New deck, so what’s the count?',
      ask: 'count',
      wrong: 'The 5 is plus 1 and the king is minus 1. My 6 is plus 1.',
      then: 'Plus 1. Your two cards cancel, so skip them both and count my 6.',
      source: ['counting-two-cards-at-once', 'what-each-cards-leaving-is-worth'],
    },
    {
      part: 'show',
      deal: { other: '6 Q', hand: '4 2', dealer: '5 10' },
      cardValues: true,
      say: 'New deck, so count everybody’s cards. The 6 and the queen cancel, and the other three make plus 3.',
      source: ['counting-two-cards-at-once', 'the-running-count'],
    },
    {
      part: 'try',
      deal: { other: 'J 9', hand: 'Q 4', dealer: '10 6' },
      say: 'New deck, and your turn. What’s the count?',
      ask: 'count',
      wrong: 'Cancel one low card with one high one. Then add up the rest.',
      then: 'Minus 2. Your 4 cancels one high card, and two are left.',
      source: ['counting-two-cards-at-once', 'the-running-count'],
    },
  ],
} satisfies LessonScript;
