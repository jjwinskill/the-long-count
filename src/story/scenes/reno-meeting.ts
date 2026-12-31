import type { SceneScript } from '../script.ts';

/**
 * Before the lessons at level 6. It sets up what's between the player and Lorraine, and no more than
 * that: they had a small hustle together, it went bad, and each is sure that the other one talked.
 * She says what she thinks, and the narrator what the player does. Nobody says that both of them are
 * innocent, because then there'd have to be somebody else, and that comes out in Las Vegas
 * (decision 64). Earl has no idea.
 */
export default {
  title: 'Reno, and an old friend',
  panels: [
    {
      place: 'motel',
      move: 'right',
      people: [{ who: 'earl', pose: 'out', at: 34, facing: 'right', enters: 'left' }],
      steps: [
        { say: 'A motel behind the bus station. One glass, two decks of cards, and nobody in.' },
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
              say: 'It isn’t what you think.',
              then: [
                {
                  who: 'lorraine',
                  say: 'You always told me what I thought. It was asking you hated.',
                },
              ],
            },
          ],
        },
        {
          say: 'Four years ago the two of you had a room and a little card game in St. Louis. Then the police had both.',
        },
        {
          say: 'Somebody had talked. It wasn’t you. That left one person, so you left her.',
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
