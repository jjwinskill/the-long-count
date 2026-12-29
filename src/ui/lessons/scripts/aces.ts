import type { LessonScript } from '../script.ts';

export default {
  title: 'Aces',
  steps: [
    {
      part: 'why',
      deal: { hand: 'A 6', dealer: '10 8', next: '3' },
      say: 'Your ace is 11 until that would bust you. Then it’s 1.',
      ask: 'play',
      right: 'hit',
      wrong: 'Seventeen only wins if I bust. One card can’t hurt you.',
      then: 'One card can’t bust a soft hand. Never stand on a soft 17 or less.',
      source: 'the-rules-the-lessons-teach',
      teaches: [{ hands: 'soft 13-17', against: '2-11', play: 'not stand' }],
    },
    {
      part: 'show',
      say: 'Soft means your ace still counts as 11. Soft 18 will do, until I show a 9 or a ten.',
      source: 'the-rules-the-lessons-teach',
      teaches: [
        { hands: 'soft 18', against: '9-10', play: 'hit' },
        { hands: 'soft 18', against: '7-8', play: 'stand' },
      ],
    },
    {
      part: 'try',
      deal: { hand: 'A 4', dealer: '5 10', next: '3 9' },
      say: 'With a 2 through 7 beside your ace, double against a 5 or 6.',
      ask: 'play',
      right: 'double',
      wrong: 'You can’t bust, and I might. Bet more.',
      then: 'Two bets for the price of one bad 5.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'soft 13-18', against: '5-6', play: 'double' }],
    },
  ],
} satisfies LessonScript;
