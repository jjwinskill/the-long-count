import type { LessonScript } from '../script.ts';

export default {
  title: 'How much',
  kitchen: 'dollars',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 9', dealer: '6 5', plays: ['stand'], next: '7' },
      say: 'First, what’s the count?',
      ask: 'count',
      wrong: 'Two low cards, one high one. The rest are zero.',
      then: 'Plus 1. A little good, so you bet a little more.',
      source: ['the-running-count', 'what-a-count-is-worth'],
    },
    {
      part: 'show',
      betTable: true,
      say: 'At zero or lower, bet $5. Every point above that is $5 more, up to $20.',
      source: 'the-bets-at-level-5',
    },
    {
      part: 'try',
      say: 'It’s plus 1. Make your bet.',
      ask: 'bet',
      low: 'That’s for a zero. You’re ahead at plus 1, so bet more.',
      high: 'Easy. That’s for a better count than plus 1.',
      then: 'Ten. Only raise when the odds are yours.',
      source: 'the-bets-at-level-5',
    },
    {
      part: 'try',
      say: 'Now say it’s minus 2.',
      ask: 'bet',
      count: -2,
      high: 'The house is ahead at minus 2. Give it as little as you can.',
      then: 'Five. After a shuffle too, because then it’s zero.',
      source: ['the-bets-at-level-5', 'the-running-count'],
    },
    {
      part: 'try',
      say: 'And now it’s plus 6.',
      ask: 'bet',
      count: 6,
      low: 'Plus 3 or higher gets your biggest bet, and 6 is higher.',
      high: 'Twenty’s the most, even at plus 6. One bad hand shouldn’t break you.',
      then: 'Twenty. A hundred hands of this win about $6, and $5 every time wins nothing.',
      source: ['the-bets-at-level-5', 'what-a-count-is-worth'],
    },
  ],
} satisfies LessonScript;
