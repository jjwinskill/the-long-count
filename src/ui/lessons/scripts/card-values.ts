import type { LessonScript } from '../script.ts';

export default {
  title: 'The count',
  steps: [
    {
      part: 'why',
      deal: { hand: '5 K', dealer: '8 9' },
      say: 'Start at zero, and let good news send it up. A 5 is used up, so which way?',
      ask: 'pick',
      picks: [
        {
          name: 'Up 1',
          right: true,
          say: 'Up 1. The higher it goes, the more the deck’s on your side.',
        },
        { name: 'Down 1', say: 'No, up. A low card that’s gone is good news.' },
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
      say: 'A 7, 8 or 9 is zero. Losing one hardly matters.',
      source: 'what-each-cards-leaving-is-worth',
    },
    {
      part: 'try',
      deal: { hand: '3 10', dealer: '6 9', next: '4', plays: ['stand'] },
      say: 'Your turn. What’s each card count?',
      ask: 'each card',
      wrong: {
        plus: 'That’s a low card, and it’s gone. Good for you.',
        zero: 'That’s a middle card. It doesn’t count.',
        minus: 'You wanted that one in the deck. So it’s bad news.',
      },
      then: 'My 9 was face down. You can’t count it till you see it.',
      source: ['what-each-cards-leaving-is-worth', 'the-running-count'],
    },
    {
      part: 'try',
      cardValues: true,
      say: 'Now add up what those five count. What’s the number?',
      ask: 'pick',
      picks: [
        { name: '+1', say: 'Three low cards, one ten. Try again.' },
        {
          name: '+2',
          right: true,
          say: 'That’s the running count, and you keep it going until I shuffle.',
        },
        { name: '+3', say: 'Don’t forget the ten. That one’s minus 1.' },
      ],
      source: ['what-each-cards-leaving-is-worth', 'the-running-count'],
    },
  ],
} satisfies LessonScript;
