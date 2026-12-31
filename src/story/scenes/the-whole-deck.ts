import type { SceneScript } from '../script.ts';

/**
 * Before level 4: Earl counts down a whole deck. Every card's value together comes to zero, so the
 * count before the last card says what that card has to be. After this the player gets a deck of
 * their own, against the clock.
 */
export default {
  title: 'The last card',
  panels: [
    {
      place: 'kitchenInMidMarch',
      people: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
      steps: [
        {
          say: 'A week later. Earl turns over a deck, one card at a time, and stops before the last.',
        },
        {
          who: 'earl',
          say: 'Fifty-one down, and I’m at plus 1. Now, a whole deck comes to zero.',
        },
        { who: 'earl', say: 'So the last card has to count minus 1. Which ones do that?' },
        {
          replies: [
            {
              say: 'A ten, a face or an ace.',
              then: [{ who: 'earl', say: 'You sound sure. I hate it when people sound sure.' }],
            },
            {
              say: 'A high one.',
              then: [{ who: 'earl', say: 'Is that a guess? Don’t answer that. Let’s see.' }],
            },
          ],
        },
      ],
    },
    {
      place: 'kitchenInMidMarch',
      shot: 'close',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        {
          say: 'Jack of clubs. Earl puts his watch on the table and shuffles.',
          about: 'earl',
        },
        { who: 'earl', say: 'If you’re off by one card, you’ll know it by the end.' },
        { who: 'earl', say: 'Your turn. Don’t hurry for my sake.' },
      ],
    },
  ],
} satisfies SceneScript;
