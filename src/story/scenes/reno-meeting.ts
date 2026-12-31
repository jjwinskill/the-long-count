import type { SceneScript } from '../script.ts';

/**
 * Before the lessons at level 6. It sets up what's between the player and Lorraine, and no more than
 * that: they had a small hustle together, it went bad, and each is sure that the other one talked.
 * Earl has no idea. Who it really was comes out in Las Vegas (decision 64).
 */
export default {
  title: 'Reno, and an old friend',
  panels: [
    {
      place: 'motel',
      move: 'right',
      people: [{ who: 'earl', pose: 'out', at: 34, facing: 'right', enters: 'left' }],
      steps: [
        {
          say: 'A motel behind the bus station. Earl knocks like somebody who owes money.',
        },
        {
          who: 'earl',
          say: 'Two decks means dividing, and I count on my fingers. So I called the best counter I know.',
        },
      ],
    },
    {
      place: 'motel',
      shot: 'medium',
      on: 'lorraine',
      people: [
        { who: 'earl', pose: 'out', at: 30, facing: 'right' },
        { who: 'lorraine', pose: 'stand', at: 62, facing: 'left', enters: 'right' },
      ],
      steps: [{ who: 'lorraine', say: 'Earl. Tell me that isn’t who I think it is.' }],
    },
    {
      place: 'motel',
      shot: 'close',
      people: [{ who: 'lorraine', pose: 'stand', at: 60, facing: 'left' }],
      steps: [
        {
          say: 'You’d know her anywhere. That’s why you’ve spent four years being somewhere else.',
          about: 'lorraine',
        },
        {
          who: 'lorraine',
          say: 'Hello, {name}. Talked to any nice policemen lately?',
          about: 'someone',
        },
        {
          replies: [
            {
              say: 'I was going to ask you that.',
              then: [{ who: 'lorraine', say: 'Then we’ve both had time to work on our lines.' }],
            },
            {
              say: 'You look well.',
              then: [{ who: 'lorraine', say: 'I look terrific. It isn’t for you.' }],
            },
            {
              say: 'I can explain.',
              then: [
                { who: 'lorraine', say: 'You could always explain. It was listening you hated.' },
              ],
            },
          ],
        },
        {
          say: 'Four years ago the two of you had a little card game in St. Louis. Then the police had it.',
        },
        {
          say: 'Somebody had talked. It wasn’t you, so it was her. She can do the same sum.',
          about: 'lorraine',
        },
      ],
    },
    {
      place: 'motel',
      people: [
        { who: 'earl', pose: 'out', at: 28, facing: 'right' },
        { who: 'lorraine', pose: 'sit', at: 60, facing: 'left' },
      ],
      steps: [
        { who: 'earl', say: 'So you two have met.' },
        { who: 'lorraine', say: 'Once or twice.' },
        {
          say: 'Earl looks at her, and then at you. Then he remembers that he wanted to see about some ice.',
          about: ['earl', 'lorraine'],
        },
        {
          who: 'lorraine',
          say: 'One week, {name}. I’ll teach you to divide. I’m not promising to be nice about it.',
        },
      ],
    },
  ],
} satisfies SceneScript;
