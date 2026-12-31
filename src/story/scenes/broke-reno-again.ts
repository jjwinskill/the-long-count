import type { SceneScript } from '../script.ts';

/** The second time in the same try, and every other time after that. */
export default {
  title: 'Broke again in Reno',
  lends: true,
  panels: [
    {
      place: 'reno',
      shot: 'close',
      people: [{ who: 'earl', pose: 'out', at: 44, facing: 'right' }],
      steps: [
        {
          who: 'earl',
          say: 'Don’t turn around. {stake}, so that’s {owed}. People will take me for a bank.',
        },
        {
          who: 'earl',
          say: 'Go on. The count hasn’t moved.',
          shuffled: 'Go on. They’ve shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
