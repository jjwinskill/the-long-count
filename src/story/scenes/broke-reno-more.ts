import type { SceneScript } from '../script.ts';

/** The third time in the same try, and every other time after that. */
export default {
  title: 'Broke once more in Reno',
  lends: true,
  panels: [
    {
      place: 'reno',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 38, facing: 'right' }],
      steps: [
        {
          say: 'Earl hands you {stake} without a word. You owe him {owed} now. The count hasn’t moved.',
          shuffled:
            'Earl hands you {stake} without a word. You owe him {owed} now. They’ve shuffled, so the count is zero.',
          about: 'earl',
        },
      ],
    },
  ],
} satisfies SceneScript;
