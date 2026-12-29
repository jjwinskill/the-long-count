import type { LessonScript } from '../script.ts';

export default {
  title: 'The count',
  steps: [
    {
      part: 'why',
      deal: { hand: '5 K', dealer: '8 9' },
      say: 'You keep one number, and good news sends it up. What does your 5 do?',
      ask: 'pick',
      picks: [
        {
          name: 'Up 1',
          right: true,
          say: 'Up 1. When the number’s high, the good cards are still in there.',
        },
        { name: 'Down 1', say: 'It’s gone, so it can’t save me. That’s good news.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'show',
      cardValues: true,
      say: 'A 2 through 6 is plus 1. Tens, faces and aces are minus 1.',
      source: 'what-each-cards-leaving-is-worth',
    },
    {
      part: 'show',
      cardValues: true,
      say: 'A 7, 8 or 9 is zero. They hardly matter.',
      source: 'what-each-cards-leaving-is-worth',
    },
    {
      part: 'try',
      deal: { hand: '3 10', dealer: '6 9', next: '4', plays: ['stand'] },
      say: 'Call each card as it lands.',
      ask: 'each card',
      wrong: {
        plus: 'That’s a low card, and it’s gone. Good for you.',
        zero: 'That’s a middle card. It doesn’t count.',
        minus: 'You wanted that one in the deck. So it’s bad news.',
      },
      then: 'My 9 was face down at first. A card only counts once you’ve seen it.',
      source: 'what-each-cards-leaving-is-worth',
    },
    {
      part: 'try',
      cardValues: true,
      say: 'Now add that hand up. What do you get?',
      ask: 'pick',
      picks: [
        { name: '+1', say: 'There are three low cards and only one ten. Count again.' },
        {
          name: '+2',
          right: true,
          say: 'That’s the running count. After every hand, I’ll ask you for it.',
        },
        { name: '+3', say: 'Don’t forget the ten. That one’s minus 1.' },
      ],
      source: 'what-each-cards-leaving-is-worth',
    },
  ],
} satisfies LessonScript;
