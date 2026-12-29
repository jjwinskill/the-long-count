import type { SceneScript } from '../script.ts';

/** The third time in the same try, and every other time after that. */
export default {
  title: 'Broke once more on the Strip',
  lends: true,
  panels: [
    {
      place: 'strip',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 40, facing: 'right' }],
      steps: [
        {
          say: 'Earl holds out {stake} before you’ve said a thing. You owe him {owed} now. The count hasn’t moved.',
          shuffled:
            'Earl holds out {stake} before you’ve said a thing. You owe him {owed} now. They’ve shuffled. The count is zero.',
          about: 'earl',
        },
      ],
    },
  ],
} satisfies SceneScript;
