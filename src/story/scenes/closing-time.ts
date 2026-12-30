import type { SceneScript } from '../script.ts';

/**
 * Before level 5: March 28, 1964. Sources differ on whether the governor shut the casinos or the
 * owners did, and so does everybody here. docs/research/hot-springs-and-town-rules.md.
 */
export default {
  title: 'Closing time',
  panels: [
    {
      place: 'kitchenInLateMarch',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        { say: 'Saturday, March 28th. For once, Earl has the radio on.' },
        {
          voice: 'The radio',
          say: 'In Hot Springs, the casinos close their doors after tonight. It’s one last evening.',
        },
        { who: 'earl', say: 'Every table in town. And nobody can agree on whose idea it was.' },
        {
          replies: [
            {
              say: 'So that’s it?',
              then: [
                {
                  who: 'earl',
                  say: 'For Hot Springs. There are other towns, and they all have tables.',
                },
              ],
            },
            {
              say: 'Should I stay home?',
              then: [
                {
                  who: 'earl',
                  say: 'On the last night? With everybody weeping on their chips? Hurry.',
                },
              ],
            },
          ],
        },
        { who: 'earl', say: 'So far you’ve bet the same every time. That was practice.' },
        {
          who: 'earl',
          say: 'Tonight the count says how much. Sit down a minute. I borrowed some chips.',
        },
      ],
    },
  ],
} satisfies SceneScript;
