import type { SceneScript } from '../script.ts';

/**
 * The first time that somebody goes broke in a try at a level in Reno. Earl may be in there as long as
 * he doesn't touch a card, and nobody may see that he knows the player.
 */
export default {
  title: 'Broke in Reno',
  lends: true,
  panels: [
    {
      place: 'reno',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 38, facing: 'right', enters: 'left' }],
      steps: [
        { say: 'Reno takes your last chip and doesn’t say thank you.' },
        {
          say: 'Somebody starts feeding dimes to the slot machine behind you. He doesn’t look your way.',
          about: 'earl',
        },
        {
          who: 'earl',
          say: 'Don’t wait for a thank-you. I dealt for thirty-one years, and I never said it once.',
        },
        {
          replies: [
            {
              say: 'The count was good.',
              then: [
                { who: 'earl', say: 'Then you lost the right way. I know it feels the same.' },
              ],
            },
            {
              say: 'The count was bad.',
              then: [{ who: 'earl', say: 'Then I hope it was a small bet.' }],
            },
          ],
        },
        {
          who: 'earl',
          say: 'There’s {stake} in that newspaper. That’s {owed} you owe me, all told.',
        },
        {
          who: 'earl',
          say: 'Go on, they’re holding your chair. Nobody’s dealt a card, so the count hasn’t moved.',
          shuffled:
            'Go on, they’re holding your chair. They’ve just shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
