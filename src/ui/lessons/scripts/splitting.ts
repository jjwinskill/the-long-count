import type { LessonScript } from '../script.ts';

export default {
  title: 'Splitting',
  steps: [
    {
      part: 'why',
      deal: { hand: '8 8', dealer: '6 J', next: 'K 10 Q' },
      say: 'Two 8s make 16, and you know how I feel about 16.',
      ask: 'play',
      right: 'split',
      wrong: 'That way you’re stuck with 16. Make two hands of it.',
      then: 'One bad hand turned into two good ones. Always split 8s and aces.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'pair 8', against: '2-11', play: 'split' },
        { hands: 'pair 11', against: '2-11', play: 'split' },
      ],
    },
    {
      part: 'show',
      say: 'Never split tens, because you’ve got 20. Never split 5s, because 10 is for doubling.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'pair 10', against: '2-11', play: 'not split' },
        { hands: 'pair 5', against: '2-11', play: 'not split' },
      ],
    },
    {
      part: 'try',
      deal: { hand: '10 K', dealer: '6 9', next: '8' },
      say: 'Twenty, and my worst card. Tempted?',
      ask: 'play',
      right: 'stand',
      wrong: 'That’s how people lose with a 20. Leave it be.',
      then: 'Twenty’s plenty.',
      source: ['when-to-double-and-when-to-split', 'how-often-the-dealer-busts'],
      teaches: [{ hands: 'pair 10', against: '6', play: 'stand' }],
    },
    {
      part: 'try',
      deal: { hand: '7 7', dealer: '5 10', next: 'J Q K' },
      say: 'A pair of 2s, 3s, 6s, 7s or 9s? Split it against a 4, 5 or 6.',
      ask: 'play',
      right: 'split',
      wrong: 'I’m showing a 5. Split them, so there’s more out here.',
      then: 'Two hands of yours against one sorry 5 of mine.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'pair 2-3', against: '4-6', play: 'split' },
        { hands: 'pair 6-7', against: '4-6', play: 'split' },
        { hands: 'pair 9', against: '4-6', play: 'split' },
      ],
    },
  ],
} satisfies LessonScript;
