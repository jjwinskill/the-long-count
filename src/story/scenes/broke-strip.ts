import type { SceneScript } from '../script.ts';

/** The first time that somebody goes broke in a try in Las Vegas. Earl can't go in, so it's outside. */
export default {
  title: 'Broke on the Strip',
  lends: true,
  panels: [
    {
      place: 'strip',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 40, facing: 'right' }],
      steps: [
        {
          say: 'Outside, Earl is leaning on his cane. It’s as near as they let him get.',
          about: 'earl',
        },
        { who: 'earl', say: 'That face paid for this whole street. Put it away.' },
        {
          replies: [
            {
              say: 'I had them.',
              then: [{ who: 'earl', say: 'You will. It takes longer than an evening.' }],
            },
            {
              say: 'They had me.',
              then: [{ who: 'earl', say: 'For tonight. They’ve had better, and it cost them.' }],
            },
          ],
        },
        { who: 'earl', say: 'Here’s {stake}. That’s {owed}, and I know where you’ll be sitting.' },
        {
          who: 'earl',
          say: 'Nobody’s dealt a card since you walked out, so the count hasn’t moved.',
          shuffled: 'They’ve just shuffled in there, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
