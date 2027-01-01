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
      wrong: 'Minus 2 over one and a half is minus 1.3. Which whole number is just below it?',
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
      say: 'That’s the running count, with these cards in it. Divide, and play your hand.',
      ask: 'play',
      right: 'stand',
      wrong: 'One deck left, so it’s a true plus 2. Stand on 16 against a 10.',
      then: 'Nobody told you the true count. Good.',
      source: 'the-plays-that-go-by-the-count',
      teaches: [{ hands: 'hard 16', against: '10', play: 'stand', from: 0 }],
    },
  ],
} satisfies LessonScript;
