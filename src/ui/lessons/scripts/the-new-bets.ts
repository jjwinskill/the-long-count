import type { LessonScript } from '../script.ts';

export default {
  title: 'The new bets',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      deal: { hand: '10 9', dealer: '6 5', plays: ['stand'], next: '2 5' },
      decks: 2,
      count: 3,
      say: 'Plus 3, and two decks left. That’s a true count of plus 1, so do you raise?',
      ask: 'pick',
      picks: [
        {
          name: 'Not yet',
          right: true,
          say: 'Not yet. Reno’s rules are worse for you, so at plus 1 you’re only about even.',
        },
        {
          name: 'Raise',
          say: 'No, not here. Reno’s rules are worse for you, so at plus 1 you’re only about even.',
        },
      ],
      source: ['what-a-true-count-is-worth-in-reno', 'the-bets-from-level-6'],
    },
    {
      part: 'show',
      betTable: true,
      say: 'From a true plus 2 you’re ahead, so raise. Each point more doubles the bet, up to $200.',
      source: ['what-a-true-count-is-worth-in-reno', 'the-bets-from-level-6'],
    },
    {
      part: 'try',
      decks: 2,
      count: 4,
      say: 'Plus 4, and two decks left. Divide first, then bet.',
      ask: 'bet',
      low: 'The true count’s plus 2, so you’re ahead. Bet more.',
      high: 'Too much. Spread the 4 over two decks.',
      then: '$50. The true count’s plus 2, and I didn’t have to hold your hand.',
      source: ['the-true-count', 'the-bets-from-level-6'],
    },
    {
      part: 'try',
      decks: 1,
      count: 4,
      say: 'Same plus 4, but one deck left.',
      ask: 'bet',
      low: 'With one deck the true count’s plus 4. That gets your biggest bet.',
      high: '$200’s the most, however high the count goes.',
      then: '$200. The same plus 4, and now your bet is four times as big.',
      source: ['the-true-count', 'the-bets-from-level-6'],
    },
  ],
} satisfies LessonScript;
