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
        { who: 'earl', say: 'So now you’ve been broke. It happens to the good ones too.' },
        {
          replies: [
            {
              say: 'I played it right.',
              then: [{ who: 'earl', say: 'Could be. The cards take their time noticing.' }],
            },
            {
              say: 'What do I do now?',
              then: [{ who: 'earl', say: 'Same as before. Only now it’s my money.' }],
            },
          ],
        },
        { who: 'earl', say: 'Here’s {stake}. You owe me {owed} now, and I write things down.' },
        {
          who: 'earl',
          say: 'Go on. Nobody’s dealt a card since you got up, so your count still holds.',
        },
      ],
    },
  ],
} satisfies SceneScript;
