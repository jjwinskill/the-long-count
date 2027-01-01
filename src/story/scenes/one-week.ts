import type { SceneScript } from '../script.ts';

/**
 * Before the lessons at level 7. Lorraine said "One week", and weeks of play have gone by since. So
 * this says why she's still there, and it's nothing kind: the last time she didn't look, the police
 * came. What she believes about that hasn't changed, and nobody says that there's more to it.
 */
export default {
  title: 'One week',
  panels: [
    {
      place: 'motel',
      move: 'left',
      people: [{ who: 'lorraine', pose: 'sit', at: 46, facing: 'right' }],
      steps: [
        {
          say: 'One week, she said. That was in April, and now it’s the middle of May.',
          about: 'lorraine',
        },
        {
          say: 'Her suitcase is still packed. It has stood by the door since the day she got here.',
          about: 'lorraine',
        },
      ],
    },
    {
      place: 'motel',
      shot: 'close',
      people: [{ who: 'lorraine', pose: 'stand', at: 60, facing: 'left' }],
      steps: [
        { who: 'lorraine', say: 'What are you looking at?' },
        {
          replies: [
            {
              say: 'You said one week.',
              then: [{ who: 'lorraine', say: 'I did. You weren’t supposed to get good.' }],
            },
            {
              say: 'Why are you still here?',
              then: [{ who: 'lorraine', say: 'Not for the company, {name}.' }],
            },
            {
              say: 'You could just leave.',
              then: [{ who: 'lorraine', say: 'And wonder what you’re up to? No, thank you.' }],
            },
          ],
        },
        {
          who: 'lorraine',
          say: 'The last time I took my eyes off you, the police had my card room by morning.',
        },
        {
          who: 'lorraine',
          say: 'I’ve had four years of wondering where you are. This time I’m staying where I can see you.',
        },
        {
          who: 'lorraine',
          say: 'And as long as I have to look at you, you might as well learn something.',
        },
      ],
    },
    {
      place: 'motel',
      shot: 'medium',
      on: 'lorraine',
      people: [
        { who: 'earl', pose: 'out', at: 32, facing: 'right', enters: 'left' },
        { who: 'lorraine', pose: 'stand', at: 62, facing: 'left' },
      ],
      steps: [
        {
          say: 'She puts a casino’s discard tray on the table. There’s room in it for two decks, and a name on the bottom.',
          about: 'lorraine',
        },
        { who: 'lorraine', say: 'I borrowed it. They have others.' },
        {
          who: 'earl',
          say: 'Gus asked me about you last night, {name}. Very politely. I said we’d never met.',
        },
        {
          who: 'lorraine',
          say: 'Tonight I’m at your table. You don’t know me, and that shouldn’t be hard.',
        },
        { who: 'lorraine', say: 'You keep an eye on Gus. I’ll keep one on you.' },
      ],
    },
  ],
} satisfies SceneScript;
