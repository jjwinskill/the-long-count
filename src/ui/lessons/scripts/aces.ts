import type { LessonScript } from '../script.ts';

export default {
  title: 'Aces',
  steps: [
    {
      part: 'why',
      deal: { hand: 'A 6', dealer: '10 8', next: '3' },
      say: 'Aces have their own rules. Yours is 11 until that would bust you, then it’s 1.',
      ask: 'play',
      right: 'hit',
      wrong: 'Seventeen only wins if I bust. You can’t bust yet, so take a card.',
      then: 'While your ace is 11, the hand is soft. Never stand on soft 17 or less.',
      source: 'the-rules-the-lessons-teach',
      teaches: [{ hands: 'soft 13-17', against: '2-11', play: 'not stand' }],
    },
    {
      part: 'show',
      say: 'A soft hand can go past 17. Hit even soft 18 against a 9 or ten.',
      source: 'the-rules-the-lessons-teach',
      teaches: [{ hands: 'soft 18', against: '9-10', play: 'hit' }],
    },
    {
      part: 'try',
      deal: { hand: 'A 4', dealer: '5 10', next: '3 9' },
      say: 'An ace with a 2 through 7, against my 5 or 6? Double it.',
      ask: 'play',
      right: 'double',
      wrong: 'You can’t bust, and I might. Bet more.',
      then: 'Two bets riding on my one bad 5.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'soft 13-18', against: '5-6', play: 'double' }],
    },
  ],
} satisfies LessonScript;
