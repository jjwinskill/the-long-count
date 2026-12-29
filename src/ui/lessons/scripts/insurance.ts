import type { LessonScript } from '../script.ts';

export default {
  title: 'Insurance',
  steps: [
    {
      part: 'why',
      deal: { hand: '10 9', dealer: 'A 7' },
      say: 'I’ve got an ace. Care to insure that 19 against a blackjack?',
      ask: 'play',
      right: 'no insurance',
      wrong: 'Sounds safe, doesn’t it? That’s how they sell it.',
      then: 'It’s only a side bet, that there’s a ten under my ace.',
      source: 'insurance-is-a-bet-on-a-ten',
    },
    {
      part: 'show',
      say: 'It pays 2 to 1, so it has to win 1 in 3. Only 4 cards in 13 are tens.',
      source: 'insurance-is-a-bet-on-a-ten',
    },
    {
      part: 'try',
      deal: { hand: 'A K', dealer: 'A 9' },
      say: 'Blackjack, and my ace again. Surely now?',
      ask: 'play',
      right: 'no insurance',
      wrong: 'Same bad bet in a nicer shirt. Say no.',
      then: 'Never take it. If that ever changes, I’ll tell you.',
      source: 'insurance-is-a-bet-on-a-ten',
    },
  ],
} satisfies LessonScript;
