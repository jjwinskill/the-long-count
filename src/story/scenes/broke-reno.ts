import type { SceneScript } from '../script.ts';

/** The first time that somebody goes broke in a try at a level in Reno. */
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
        { who: 'earl', say: 'Thank you. There. Somebody ought to.' },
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
              then: [{ who: 'earl', say: 'Then I hope it was a small one.' }],
            },
          ],
        },
        { who: 'earl', say: 'Here’s {stake}. That’s {owed} you owe me, all told.' },
        {
          who: 'earl',
          say: 'They’re holding your chair, and nobody’s dealt a card. The count hasn’t moved.',
          shuffled:
            'They’re holding a chair for you. They’ve just shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
