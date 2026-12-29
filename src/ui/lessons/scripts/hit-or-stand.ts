import type { LessonScript } from '../script.ts';

export default {
  title: 'Hit or stand',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 6', dealer: '6 10', next: 'K' },
      say: 'You’ve got 16, and I’ve got a 6. What do you do?',
      ask: 'play',
      right: 'stand',
      wrong: 'Careful. Draw anything over a 5 and you’re done.',
      then: 'You did nothing, and I busted. That’s the best a 16 can hope for.',
      source: 'the-rules-the-lessons-teach',
      teaches: [{ hands: 'hard 16', against: '6', play: 'stand' }],
    },
    {
      part: 'show',
      say: 'A 2 through 6 is trouble for me. With 13 or more, stand and hope I bust.',
      source: 'how-often-the-dealer-busts',
      teaches: [{ hands: 'hard 13-20', against: '2-6', play: 'stand' }],
    },
    {
      part: 'try',
      deal: { hand: '10 6', dealer: '10 7', next: '4' },
      say: 'Same 16. Now I’ve got a ten.',
      ask: 'play',
      right: 'hit',
      wrong: 'I won’t bust often with that. Take a card.',
      then: 'Against my 7 or higher, or my ace, hit until you’ve got 17.',
      source: ['the-rules-the-lessons-teach', 'how-often-the-dealer-busts'],
      teaches: [
        { hands: 'hard 12-16', against: '7-11', play: 'hit' },
        { hands: 'hard 17-20', against: '2-11', play: 'stand' },
      ],
    },
    {
      part: 'try',
      deal: { hand: '10 2', dealer: '3 10', next: '7 9' },
      say: 'Twelve is the odd one. Stand on it only against a 4, 5 or 6.',
      ask: 'play',
      right: 'hit',
      wrong: 'That’s a 3 I’m showing. Look again.',
      then: 'Right. Only a ten could bust you.',
      source: 'the-rules-the-lessons-teach',
      teaches: [
        { hands: 'hard 12', against: '4-6', play: 'stand' },
        { hands: 'hard 12', against: '2-3', play: 'hit' },
        { hands: 'hard 12', against: '7-11', play: 'hit' },
      ],
    },
  ],
} satisfies LessonScript;
