import type { SceneScript } from '../script.ts';

/** Before level 3: the first night in a real club. */
export default {
  title: 'The first night out',
  panels: [
    {
      place: 'club',
      move: 'right',
      people: [
        { who: 'waitress', pose: 'stand', at: 26, facing: 'right' },
        { who: 'dub', pose: 'stand', at: 84, facing: 'left' },
      ],
      steps: [
        {
          say: 'The second Saturday in March. A club downtown, with a band and its own palm trees.',
        },
        { say: 'Nobody looks up when you walk in. You try not to take it personally.' },
      ],
    },
    {
      place: 'club',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'out', at: 40, facing: 'right' }],
      steps: [
        { who: 'earl', say: 'See that? Nobody saw you. That’s the best thing you’ve got.' },
        {
          replies: [
            {
              say: 'I wore my good shoes.',
              then: [{ who: 'earl', say: 'Nobody saw those either. Keep it that way.' }],
            },
            {
              say: 'What if somebody talks to me?',
              then: [
                {
                  who: 'earl',
                  say: 'Then talk. People who are counting go quiet. So don’t go quiet.',
                },
              ],
            },
            {
              say: 'You’re not staying?',
              then: [{ who: 'earl', say: 'I’ll be at the bar. You and I have never met.' }],
            },
          ],
        },
        {
          who: 'earl',
          say: 'The belly by the door is Dub Hensley. He runs the floor, and he never forgets a face.',
          about: 'dub',
        },
        { who: 'earl', say: 'So don’t give him one. Now go lose a little sleep.', about: 'dub' },
      ],
    },
    {
      place: 'club',
      shot: 'medium',
      people: [{ who: 'dealer', pose: 'deal', at: 50, facing: 'left' }],
      steps: [
        {
          who: 'dealer',
          say: 'Evening! Sit, sit. I’m Virgil. This is the friendly table. The others are only polite.',
        },
      ],
    },
  ],
} satisfies SceneScript;
