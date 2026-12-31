import type { LessonScript } from '../script.ts';

export default {
  title: 'Round down',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      deal: { hand: '5 6', dealer: '5 2', plays: ['double'], next: '8 3 8' },
      decks: 2,
      count: 5,
      say: 'Plus 5 over two decks is plus 2 and a half. Which whole number do you use?',
      ask: 'pick',
      picks: [
        {
          name: '+2',
          right: true,
          say: 'Plus 2. Always take the lower one, so you never bet too much.',
        },
        { name: '+3', say: 'No, plus 3 is too high. Always take the lower one.' },
      ],
      source: 'rounding-the-true-count',
    },
    {
      part: 'show',
      decks: 2,
      count: -3,
      say: 'Below zero too: minus 3 over two decks is minus 1 and a half. The lower one is minus 2.',
      source: 'rounding-the-true-count',
    },
    {
      part: 'try',
      decks: 2,
      count: -5,
      say: 'Minus 5, and two decks left. What’s the true count?',
      ask: 'true count',
      wrong: 'That’s minus 2 and a half. Which whole number is just below it?',
      then: 'Minus 3. It’s the whole number just below minus 2 and a half.',
      source: 'rounding-the-true-count',
    },
    {
      part: 'try',
      decks: 2,
      count: 3,
      say: 'Plus 3, and two decks left.',
      ask: 'true count',
      wrong: 'That’s plus 1 and a half. Take the lower one.',
      then: 'Plus 1. Round down above zero, below zero, and when you’d rather not.',
      source: 'rounding-the-true-count',
    },
  ],
} satisfies LessonScript;
