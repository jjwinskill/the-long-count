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
          say: 'Earl counts out {stake} without a word. You owe him {owed} now. Your count still holds.',
          about: 'earl',
        },
      ],
    },
  ],
} satisfies SceneScript;
