import type { LessonScript } from '../script.ts';

export default {
  title: 'Why divide',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      deal: { hand: '6 5', dealer: '6 4', plays: ['double'], next: '9 9' },
      decks: 2,
      count: 4,
      say: 'Plus 4 means four extra high cards are left, in two decks. If only one deck was left, would you be better off?',
      ask: 'pick',
      picks: [
        {
          name: 'Better',
          right: true,
          say: 'Better. Those four are still in there, with half as many cards around them.',
        },
        {
          name: 'The same',
          say: 'No, you’d be better off. It’s still four, with half as many cards around them.',
        },
        {
          name: 'Worse',
          say: 'No, you’d be better off. Four out of one deck is more than four out of two.',
        },
      ],
      source: ['the-true-count', 'what-a-true-count-is-worth-in-reno'],
    },
    {
      part: 'show',
      decks: 2,
      count: 4,
      shares: true,
      say: 'So share it out over the decks. Plus 4 over two decks is plus 2 for each deck.',
      source: 'the-true-count',
    },
    {
      part: 'show',
      decks: 2,
      count: 4,
      shares: true,
      say: 'That’s the true count: the running count, divided by the decks left.',
      source: 'the-true-count',
    },
    {
      part: 'try',
      decks: 2,
      count: 6,
      say: 'Plus 6, and two decks left. What’s the true count?',
      ask: 'true count',
      wrong: 'Share the 6 out over two decks.',
      then: 'Plus 3. So you can divide.',
      source: 'the-true-count',
    },
    {
      part: 'try',
      decks: 1,
      count: 4,
      say: 'Plus 4, and one deck left.',
      ask: 'true count',
      wrong: 'There’s only one deck, so that deck gets all 4.',
      then: 'Plus 4. With one deck left, both counts are the same.',
      source: 'the-true-count',
    },
  ],
} satisfies LessonScript;
