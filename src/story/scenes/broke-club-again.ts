import type { SceneScript } from '../script.ts';

/** The second time in the same try, and every other time after that. */
export default {
  title: 'Broke again in Hot Springs',
  lends: true,
  panels: [
    {
      place: 'club',
      shot: 'close',
      people: [{ who: 'earl', pose: 'out', at: 44, facing: 'right' }],
      steps: [
        { who: 'earl', say: 'Again? My coat’s getting lighter. {stake}, so that’s {owed}.' },
        {
          who: 'earl',
          say: 'Same chair, same count. Sit.',
          shuffled: 'Same chair. The deck’s just been shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
