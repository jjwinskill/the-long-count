import type { SceneScript } from '../script.ts';

/** The first time that somebody goes broke in a try at a level in Hot Springs. */
export default {
  title: 'Broke in Hot Springs',
  lends: true,
  panels: [
    {
      place: 'club',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 42, facing: 'right', enters: 'left' }],
      steps: [
        {
          say: 'Your last chip goes into the rack. At the bar, Earl puts down his glass.',
          about: 'earl',
        },
        { who: 'earl', say: 'Broke. It happens to the good ones too.' },
        {
          replies: [
            {
              say: 'I played it right.',
              then: [{ who: 'earl', say: 'Could be. The cards take their time noticing.' }],
            },
            {
              say: 'What do I do now?',
              then: [
                {
                  who: 'earl',
                  say: 'Play the way you did before. Mind the money, though, it’s mine.',
                },
              ],
            },
          ],
        },
        { who: 'earl', say: 'Here’s {stake}. That makes {owed} you owe me, and you never saw me.' },
        {
          who: 'earl',
          say: 'Go on. Nobody’s dealt a card since you got up, so the count hasn’t moved.',
          shuffled: 'Go on. Virgil’s just shuffled, so the count’s back to zero.',
        },
      ],
    },
  ],
} satisfies SceneScript;
