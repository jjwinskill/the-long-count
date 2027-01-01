import type { LessonScript } from '../script.ts';

/** Level 7: the other two things to do about a pit boss, and what it costs to leave a shoe. */
export default {
  title: 'Sit or walk',
  who: 'lorraine',
  steps: [
    {
      part: 'why',
      after: { cards: 27, count: -4 },
      deal: { other: '10 8', hand: '', dealer: '5 10', next: '9' },
      pit: 'on the phone',
      running: true,
      say: 'The count’s bad, and Gus is on the phone. So don’t bet: sit one out.',
      ask: 'lever',
      lever: 'sit out',
      then: 'It cost you nothing, and he hung up. But those cards still count.',
      source: 'what-makes-a-pit-boss-look-up',
    },
    {
      part: 'show',
      say: 'You can sit out two in a row. After that, the dealer wants to see a few bets first.',
      source: 'what-makes-a-pit-boss-look-up',
    },
    {
      part: 'try',
      pit: 'on the phone',
      say: 'And when nothing helps any more, get up. Walk away.',
      ask: 'lever',
      lever: 'walk away',
      then: 'You keep every dollar, but right answers from that shoe don’t count. Mistakes do.',
      source: 'what-makes-a-pit-boss-look-up',
    },
  ],
} satisfies LessonScript;
