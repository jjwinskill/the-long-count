import type { LessonScript } from '../script.ts';

export default {
  title: 'A whole hand',
  kitchen: 'matchsticks',
  steps: [
    {
      part: 'why',
      deal: { other: '10 8', hand: 'J 2', dealer: '10 6', next: '5 K' },
      say: 'You’ll be asked after the hand, when more cards are out. What’s the count so far?',
      ask: 'count',
      wrong: 'Pairs first. My face-down card doesn’t count yet.',
      then: 'Minus 2. Now hold on to the number, and forget the cards.',
      source: ['counting-two-cards-at-once', 'the-running-count'],
    },
    {
      part: 'show',
      say: 'Play your 12. Every new card moves the number.',
      ask: 'play',
      right: 'hit',
      wrong: 'Twelve only wins if I bust. Take a card.',
      then: 'You drew a 5. I turned over a 6, drew a king, and busted.',
      source: ['the-running-count', 'the-rules-the-lessons-teach'],
      teaches: [{ hands: 'hard 12', against: '10', play: 'hit' }],
    },
    {
      part: 'try',
      say: 'The hand’s over. What’s the count now?',
      ask: 'count',
      wrong: 'You had minus 2. Add only the three cards that came after.',
      then: 'Minus 1. You only ever hold one number, and add what’s new.',
      source: 'the-running-count',
    },
  ],
} satisfies LessonScript;
