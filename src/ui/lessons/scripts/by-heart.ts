import type { LessonScript } from '../script.ts';

/** Level 8: an exact true count, no more bet advice, and everything at once. */
export default {
  title: 'By heart',
  who: 'lorraine',
  motel: true,
  steps: [
    {
      part: 'why',
      after: { cards: 22, count: 0 },
      deal: { hand: '10 9', dealer: '10 7', plays: ['stand'], clears: true },
      say: 'Being one off used to be fine. Now only the exact true count is right.',
      ask: 'true count',
      wrong: 'One and a half left, so that’s minus 4 over 3. Which whole number is just below it?',
      then: 'Minus 2. Minus 1 would’ve been wrong, because you always round down.',
      source: ['rounding-the-true-count', 'less-than-one-deck-left'],
    },
    {
      part: 'show',
      countPlays: true,
      say: 'All five. From these true counts up, you insure or you stand.',
      source: 'the-plays-that-go-by-the-count',
    },
    {
      part: 'try',
      after: { cards: 52, count: 3 },
      say: 'And nobody tells you what to bet any more. So?',
      ask: 'bet',
      low: 'One deck left, so the true count’s plus 3. Bet more.',
      high: 'Too much. Plus 3 isn’t your biggest bet yet.',
      then: '$100. You know that table by now.',
      source: ['the-true-count', 'the-bets-from-level-6'],
    },
    {
      part: 'try',
      deal: { sameDeck: true, hand: '10 6', dealer: 'Q 5', next: '9' },
      running: true,
      say: 'Count what’s on the table, and play it.',
      ask: 'play',
      right: 'stand',
      wrong: 'You’re at plus 2, and there’s one deck left. Stand from 0 up.',
      then: 'Nobody told you that count. Good.',
      source: 'the-plays-that-go-by-the-count',
    },
  ],
} satisfies LessonScript;
