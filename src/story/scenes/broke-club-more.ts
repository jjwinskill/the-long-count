import type { SceneScript } from '../script.ts';

/** The third time in the same try, and every other time after that. */
export default {
  title: 'Broke once more in Hot Springs',
  lends: true,
  panels: [
    {
      place: 'club',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 42, facing: 'right' }],
      steps: [
        {
          say: 'Earl already has {stake} in his hand. You owe him {owed} now. The count hasn’t moved.',
          shuffled:
            'Earl already has {stake} in his hand. You owe him {owed} now. The deck’s been shuffled, so the count is zero.',
          about: 'earl',
        },
      ],
    },
  ],
} satisfies SceneScript;
