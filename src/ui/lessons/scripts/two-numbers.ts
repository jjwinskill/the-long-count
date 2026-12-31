import type { LessonScript } from '../script.ts';

export default {
  title: 'Two numbers',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      deal: { other: '6 5', hand: '6 7', dealer: '3 10', plays: ['stand'], next: '4 5' },
      say: 'In Reno you see the decks left, but you keep the running count. After this first hand, what’s the count?',
      ask: 'count',
      wrong: 'Count everybody’s cards. Low ones are plus 1, and high ones are minus 1.',
      then: 'Plus 5. Always add to the running count, and never to the true count.',
      source: ['the-running-count', 'the-true-count'],
    },
    {
      part: 'show',
      decks: 4,
      count: 9,
      say: 'Say there were four decks left. Plus 9 would be a true plus 2, rounded down: $50.',
      source: ['the-true-count', 'the-bets-from-level-6'],
    },
    {
      part: 'show',
      decks: 2,
      count: 9,
      say: 'With two left, that same 9 is a true plus 4: $200.',
      source: ['the-true-count', 'the-bets-from-level-6'],
    },
    {
      part: 'try',
      decks: 2,
      say: 'Now your own plus 5, and two decks left. Your bet?',
      ask: 'bet',
      low: 'The true count’s plus 2, so you’re ahead. Bet more.',
      high: 'Too much. That’s plus 2 and a half, so take the lower one.',
      then: '$50. Keep that plus 5 in your head, because nobody else will.',
      source: ['the-true-count', 'rounding-the-true-count', 'the-bets-from-level-6'],
    },
  ],
} satisfies LessonScript;
