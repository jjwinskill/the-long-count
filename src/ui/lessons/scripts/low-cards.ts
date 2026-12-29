import type { LessonScript } from '../script.ts';

export default {
  title: 'Low and high',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 8', dealer: '6 J', plays: ['stand'], holds: true },
      say: 'I’ve got 16, and the rules make me hit. Hand me a card.',
      ask: 'pick',
      all: true,
      picks: [
        { name: 'A five', card: '5', next: '5', say: 'Twenty-one, and I win.' },
        { name: 'A king', card: 'K', next: 'K', say: 'Bust, and you win.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'show',
      say: 'You can stand on 16, and I can’t. So I need low cards more than you.',
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'show',
      say: 'Tens and aces are yours. Tens bust me, and aces make blackjacks that pay extra.',
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'try',
      deal: { hand: '4 K', dealer: '9 7' },
      say: 'Your 4 won’t come back until I shuffle. Is that good for your next hand?',
      ask: 'pick',
      picks: [
        { name: 'Good', right: true, say: 'It is. That’s one less card that can save me.' },
        { name: 'Bad', say: 'No, it’s good. That 4 can’t save me anymore.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'try',
      say: 'Your king won’t come back either. Good?',
      ask: 'pick',
      picks: [
        { name: 'Good', say: 'No, it’s bad. A king that’s gone can’t bust me.' },
        { name: 'Bad', right: true, say: 'It’s bad. You want the kings in there.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
  ],
} satisfies LessonScript;
