import type { LessonScript } from '../script.ts';

export default {
  title: 'Why bet more',
  kitchen: 'dollars',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 9', dealer: '5 6', plays: ['stand'], next: '4 2' },
      say: 'The count’s plus 3, so there are plenty of tens left. Bet more now, or less?',
      ask: 'pick',
      picks: [
        {
          name: 'More',
          right: true,
          say: 'More. You can still lose it, but the odds are on your side.',
        },
        { name: 'Less', say: 'No, more. The higher the count, the better for you.' },
      ],
      source: ['what-a-count-is-worth', 'why-low-cards-leaving-helps'],
    },
    {
      part: 'show',
      say: 'At plus 3, every $100 you bet wins about $2 on average. At minus 3, it loses about $2.',
      source: 'what-a-count-is-worth',
    },
    {
      part: 'show',
      say: 'At zero it’s about even. So the high counts are where the money is.',
      source: 'what-a-count-is-worth',
    },
    {
      part: 'try',
      say: 'You get to make one big bet tonight. When?',
      ask: 'pick',
      picks: [
        { name: 'At −3', say: 'That’s when the house is ahead. Try again.' },
        { name: 'At 0', say: 'That’s about a coin toss. You can do better.' },
        { name: 'At +3', right: true, say: 'Big when the count’s good, small when it’s not.' },
      ],
      source: 'what-a-count-is-worth',
    },
    {
      part: 'try',
      say: 'Bet like that, $5 to $20, and 100 hands win about $6 on average. The same bet every time about breaks even.',
      source: ['what-a-count-is-worth', 'the-bets-at-level-5'],
    },
  ],
} satisfies LessonScript;
