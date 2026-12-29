import type { LessonScript } from '../script.ts';

export default {
  title: 'Low and high',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 8', dealer: '6 J', plays: ['stand'], holds: true },
      say: 'I’ve got 16, and the rules say I have to hit. Hand me a card.',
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
      say: 'Low cards save me, because I have to hit. Every one that’s gone is good for you.',
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'show',
      say: 'Tens and aces are your cards. They bust me, and your blackjacks pay extra.',
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'try',
      deal: { hand: '4 K', dealer: '9 7' },
      say: 'Your 4 is out of the deck now. Good for you, or bad?',
      ask: 'pick',
      picks: [
        { name: 'Good', right: true, say: 'Good. That’s one less card that can save me.' },
        { name: 'Bad', say: 'Not for you. That 4 can’t save me anymore.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
    {
      part: 'try',
      say: 'Your king’s gone too. Good for you, or bad?',
      ask: 'pick',
      picks: [
        { name: 'Good', say: 'Not this one. A king that’s gone can’t bust me.' },
        { name: 'Bad', right: true, say: 'Bad. You want the kings still in there.' },
      ],
      source: 'why-low-cards-leaving-helps',
    },
  ],
} satisfies LessonScript;
