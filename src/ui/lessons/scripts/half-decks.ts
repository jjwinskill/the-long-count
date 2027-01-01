import type { LessonScript } from '../script.ts';

/** Level 7: half decks, and never anything finer. */
export default {
  title: 'Half decks',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      after: { cards: 22, count: 7 },
      deal: { hand: '10 9', dealer: '10 7', plays: ['stand'], clears: true },
      trayMarks: [0.5, 1],
      running: true,
      say: 'Plus 5, and half a deck’s in the tray. How many are really left?',
      ask: 'pick',
      picks: [
        { name: 'One', say: 'No, that would be a whole deck in the tray. It’s only half of one.' },
        {
          name: '1½',
          right: true,
          say: 'One and a half. So it’s a true plus 3, and your bet’s twice as big.',
        },
        { name: 'Two', say: 'Close. But then you’d bet half as much as you should.' },
      ],
      source: ['how-precisely-people-judge-decks-left', 'the-true-count', 'the-bets-from-level-6'],
    },
    {
      part: 'show',
      trayMarks: [0.5, 1, 1.5],
      say: 'Half decks are as fine as it gets. Don’t squint for a quarter.',
      source: ['how-precisely-people-judge-decks-left', 'less-than-one-deck-left'],
    },
    {
      part: 'try',
      after: { cards: 29, count: 0 },
      say: 'No marks. How many are left, to the nearest half?',
      ask: 'decks left',
      marks: 'half',
      wrong: 'There’s about half a deck in the tray. Take that away from two.',
      then: 'One and a half.',
      source: 'how-precisely-people-judge-decks-left',
    },
    {
      part: 'try',
      after: { cards: 26, count: 6 },
      say: 'Plus 6. Look at the tray, and divide.',
      ask: 'true count',
      wrong: 'One and a half left. Double both numbers: that’s 12 over 3.',
      then: 'Plus 4. That gets your biggest bet, and nobody had to help you.',
      source: ['the-true-count', 'less-than-one-deck-left', 'the-bets-from-level-6'],
    },
  ],
} satisfies LessonScript;
