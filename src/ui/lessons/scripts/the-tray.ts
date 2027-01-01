import type { LessonScript } from '../script.ts';

/** Level 7: the table doesn't say any more how many decks are left. Whole decks first. */
export default {
  title: 'The tray',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      after: { cards: 48, count: 0 },
      deal: { hand: '10 9', dealer: '10 7', plays: ['stand'], clears: true },
      trayMarks: [1, 2],
      say: 'From tonight nobody tells you the decks left. One deck’s in that tray, out of two: how many are left?',
      ask: 'pick',
      picks: [
        {
          name: 'One',
          right: true,
          say: 'One. Used cards go in the tray, and the rest are still to come.',
        },
        { name: 'Two', say: 'No, two is what you began with. One of them’s in the tray already.' },
      ],
      source: ['how-thick-a-deck-looks', 'how-precisely-people-judge-decks-left'],
    },
    {
      part: 'show',
      trayMarks: [1, 2],
      say: 'Look at the white edges. One deck is about a quarter as high as it’s wide.',
      source: 'how-thick-a-deck-looks',
    },
    {
      part: 'try',
      after: { cards: 12, count: 0 },
      say: 'Now without the marks. To the nearest whole deck, how many are left?',
      ask: 'decks left',
      marks: 'whole',
      wrong: 'There’s hardly anything in the tray, so nearly all of it is left.',
      then: 'Two. Hardly anything’s gone.',
      source: 'how-precisely-people-judge-decks-left',
    },
    {
      part: 'try',
      after: { cards: 57, count: 0 },
      say: 'A while later. How many now?',
      ask: 'decks left',
      marks: 'whole',
      wrong: 'There’s about one deck in the tray. Take that away from two.',
      then: 'One. Look at the tray, and take it away from two.',
      source: 'how-precisely-people-judge-decks-left',
    },
  ],
} satisfies LessonScript;
