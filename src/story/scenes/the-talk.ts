import type { SceneScript } from '../script.ts';

/**
 * Before level 2. Where Earl has the count from: a talk by an engineer in Las Vegas, in November
 * 1963. The facts are in docs/research/1960s-setting.md, and nobody real is named.
 */
export default {
  title: 'What the engineer said',
  panels: [
    {
      place: 'kitchen',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        { who: 'earl', say: 'All right. You’ve stopped hurting yourself.' },
        {
          who: 'earl',
          say: 'Last November I went to a talk in Las Vegas. Computer people. Short sleeves, all of them.',
        },
        { who: 'earl', say: 'One engineer gets up and takes blackjack apart in ten minutes.' },
        {
          replies: [
            {
              say: 'And they let that happen?',
              then: [
                {
                  who: 'earl',
                  say: 'The casino was downstairs. Nobody who ran it came up to listen.',
                },
              ],
            },
            {
              say: 'What did you say?',
              then: [
                {
                  who: 'earl',
                  say: 'Nothing. Thirty-one years at it, and I was taking notes on a napkin.',
                },
              ],
            },
          ],
        },
        { who: 'earl', say: 'All you do is add and subtract one. Here, I’ll show you.' },
      ],
    },
  ],
} satisfies SceneScript;
