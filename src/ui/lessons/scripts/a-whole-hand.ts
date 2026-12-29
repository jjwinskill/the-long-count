import type { LessonScript } from '../script.ts';

export default {
  title: 'A whole hand',
  kitchen: 'matchsticks',
  steps: [
    {
      part: 'why',
      deal: { other: '10 8', hand: 'J 2', dealer: '10 6', next: '5 K' },
      say: 'More cards come while you play. New deck: what’s the count so far?',
      ask: 'count',
      wrong: 'Cancel a low card with a high one. My face-down card doesn’t count yet.',
      then: 'Minus 2. Hold on to the number, and forget the cards.',
      source: ['counting-two-cards-at-once', 'the-running-count'],
    },
    {
      part: 'show',
      say: 'Play your 12. Add each new card to your minus 2 as it lands.',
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
      wrong: 'You had minus 2. Add only the three cards you’ve seen since.',
      then: 'Minus 1. You only ever hold one number, and add what’s new.',
      source: 'the-running-count',
    },
  ],
} satisfies LessonScript;
