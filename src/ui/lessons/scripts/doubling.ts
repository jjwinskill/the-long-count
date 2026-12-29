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
      then: 'Twice the bet, one card, and you’re done.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'hard 11', against: '6', play: 'double' }],
    },
    {
      part: 'show',
      say: 'With 10 or 11 on two cards, double if I’m showing less. A 10 just hits against my ace.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'hard 11', against: '2-10', play: 'double' },
        { hands: 'hard 10', against: '2-9', play: 'double' },
        { hands: 'hard 10', against: '11', play: 'hit' },
      ],
    },
    {
      part: 'try',
      deal: { hand: '6 4', dealer: '10 7', next: '9' },
      say: 'You’ve got 10, and so have I.',
      ask: 'play',
      right: 'hit',
      wrong: 'I’m not showing less. One bet is plenty.',
      then: 'A tie isn’t enough, so you just take a card.',
      source: 'when-to-double-and-when-to-split',
      teaches: [{ hands: 'hard 10', against: '10', play: 'hit' }],
    },
    {
      part: 'try',
      deal: { hand: '5 4', dealer: '5 10', next: '2 6' },
      say: 'Nine isn’t much. Double it against a 3 through 6.',
      ask: 'play',
      right: 'double',
      wrong: 'Look what I’m showing. It hardly gets better.',
      then: 'Right play, wrong card. Do that a thousand times, and you’re way ahead.',
      source: 'when-to-double-and-when-to-split',
      teaches: [
        { hands: 'hard 9', against: '3-6', play: 'double' },
        { hands: 'hard 9', against: '7-11', play: 'hit' },
      ],
    },
  ],
} satisfies LessonScript;
