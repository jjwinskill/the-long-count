import type { SceneScript } from '../script.ts';

/** The second time in the same try, and every other time after that. */
export default {
  title: 'Broke again on the Strip',
  lends: true,
  panels: [
    {
      place: 'strip',
      shot: 'close',
      people: [{ who: 'earl', pose: 'out', at: 44, facing: 'right' }],
      steps: [
        { who: 'earl', say: '{stake}. That’s {owed}. I’ve had cheaper hobbies.' },
        {
          who: 'earl',
          say: 'Back you go. Same count.',
          shuffled: 'Back you go. They’ve shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
