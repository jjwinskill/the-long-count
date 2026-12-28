import type { SceneScript } from '../script.ts';

/** Before level 6. A draft: session 15 has the last word. */
export default {
  title: 'Reno, and an old friend',
  panels: [
    {
      place: 'reno',
      move: 'right',
      people: [
        { who: 'gus', pose: 'stand', at: 66, facing: 'left' },
        { who: 'earl', pose: 'out', at: 32, facing: 'right', enters: 'left' },
      ],
      steps: [
        { say: 'Reno. No clocks, no windows, and nobody asks where you got the black eye.' },
        {
          who: 'earl',
          say: 'The hat is Gus Lindqvist. He’s seen every move there is. Don’t show him one.',
          about: 'gus',
        },
        {
          who: 'gus',
          say: 'Front desk? It’s Gus. Tackett’s back. No, he isn’t dead. I’m looking at him.',
          doing: { gus: 'phone' },
          about: 'earl',
        },
      ],
    },
    {
      place: 'reno',
      shot: 'medium',
      on: 'earl',
      people: [
        { who: 'earl', pose: 'out', at: 34, facing: 'right' },
        { who: 'lorraine', pose: 'stand', at: 66, facing: 'left', enters: 'right' },
      ],
      steps: [
        {
          who: 'earl',
          say: 'Two decks means dividing, and I count on my fingers. So I called the best counter I know.',
        },
        { who: 'lorraine', say: 'Earl. Tell me that isn’t who I think it is.' },
      ],
    },
    {
      place: 'reno',
      shot: 'close',
      people: [{ who: 'lorraine', pose: 'stand', at: 60, facing: 'left' }],
      steps: [
        {
          say: 'You’d know her anywhere. That’s why you’ve spent four years somewhere else.',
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
      ],
    },
    {
      place: 'reno',
      people: [
        { who: 'earl', pose: 'out', at: 30, facing: 'right' },
        { who: 'lorraine', pose: 'sit', at: 60, facing: 'left' },
      ],
      steps: [
        { who: 'earl', say: 'So you two have met.' },
        {
          who: 'lorraine',
          say: 'One week, Earl. I’ll teach {name} to divide. I’m not promising to be nice about it.',
        },
      ],
    },
  ],
} satisfies SceneScript;
