import type { LessonScript } from '../script.ts';

export default {
  title: 'Doubling',
  steps: [
    {
      part: 'why',
      deal: { hand: '6 5', dealer: '6 10', next: 'K 9' },
      say: 'You’ve got 11, and any ten makes it 21. Now’s the time to bet more.',
      ask: 'play',
      right: 'double',
      wrong: 'That wins one bet. I’d want two down.',
      then: 'Twice the bet, and exactly one card. That’s doubling.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'hard 11', against: '6', play: 'double' }],
    },
    {
      part: 'show',
      say: 'Double 11 against a 2 through 10. Double 10 against a 2 through 9.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'hard 11', against: '2-10', play: 'double' },
        { hands: 'hard 10', against: '2-9', play: 'double' },
      ],
    },
    {
      part: 'try',
      deal: { hand: '6 4', dealer: '10 7', next: '9' },
      say: 'You’ve got 10, and so have I. Go on.',
      ask: 'play',
      right: 'hit',
      wrong: 'Not into my ten. One bet is plenty here.',
      then: 'Good. You only double when you’ve got the better of it.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'hard 10', against: '10', play: 'hit' }],
    },
    {
      part: 'try',
      deal: { hand: '5 4', dealer: '5 10', next: 'J 8' },
      say: 'Nine isn’t much. Double it only against a 3 through 6.',
      ask: 'play',
      right: 'double',
      wrong: 'I’m showing a 5. That’s as good as it gets.',
      then: 'My weak card, your big bet. That’s the idea.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'hard 9', against: '3-6', play: 'double' },
        { hands: 'hard 9', against: '7-11', play: 'hit' },
      ],
    },
  ],
} satisfies LessonScript;
