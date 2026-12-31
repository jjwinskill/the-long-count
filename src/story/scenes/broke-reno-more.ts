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
          say: 'A newspaper lands on the next chair, with {stake} in it. You owe Earl {owed}. The count hasn’t moved.',
          shuffled:
            'A newspaper lands on the next chair, with {stake} in it. You owe Earl {owed}. They’ve shuffled, so the count is zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
