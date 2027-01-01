import type { LessonScript } from '../script.ts';

/** Level 8: Earl said at level 1 that he'd tell, and this is where he does. */
export default {
  title: 'Insurance now',
  motel: true,
  steps: [
    {
      part: 'why',
      after: { cards: 50, count: 5 },
      deal: { hand: '10 9', dealer: 'A K' },
      trueCount: true,
      say: 'I said never take insurance, and that I’d tell you if that changed. Well, the true count’s plus 3.',
      ask: 'play',
      right: 'insurance',
      wrong: 'I know what I said. From plus 3 up, take it.',
      then: 'You lost $25 on the hand, and won $25 on the insurance. You’re even.',
      source: ['insurance-is-a-bet-on-a-ten', 'the-plays-that-go-by-the-count'],
    },
    {
      part: 'show',
      say: 'From a true plus 3, more than one card in three is a ten. That’s all it needs.',
      source: ['insurance-is-a-bet-on-a-ten', 'the-plays-that-go-by-the-count'],
    },
    {
      part: 'try',
      after: { cards: 50, count: 4 },
      deal: { hand: '10 9', dealer: 'A 8' },
      trueCount: true,
      say: 'Plus 2, and my ace again.',
      ask: 'play',
      right: 'no insurance',
      wrong: 'Not yet. It takes plus 3.',
      then: 'Below plus 3, it’s still never.',
      source: 'the-plays-that-go-by-the-count',
    },
    {
      part: 'try',
      after: { cards: 50, count: 7 },
      deal: { hand: 'A K', dealer: 'A 9' },
      trueCount: true,
      say: 'Plus 4, and now you’ve got a blackjack.',
      ask: 'play',
      right: 'insurance',
      wrong: 'Your own cards don’t matter. The count does.',
      then: 'Whatever you’re holding, it only goes by the count.',
      source: 'the-plays-that-go-by-the-count',
    },
  ],
} satisfies LessonScript;
