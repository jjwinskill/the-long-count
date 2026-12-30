import type { SceneScript } from '../script.ts';

/**
 * Before level 4: the player counts down a whole deck. Every card's value together comes to zero, so
 * the count before the last card says what that card has to be.
 */
export default {
  title: 'The last card',
  panels: [
    {
      place: 'kitchenInMidMarch',
      people: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
      steps: [
        {
          say: 'A week later. Earl turns over the deck, one card at a time, and stops before the last.',
        },
        { who: 'earl', say: 'Fifty-one down. Tell me about the one I’m holding.' },
        {
          say: 'You’re at plus 1, and a whole deck comes to zero. So the last card has to count minus 1.',
        },
        {
          replies: [
            {
              say: 'It’s a ten, a face or an ace.',
              then: [{ who: 'earl', say: 'You sound sure. I hate it when people sound sure.' }],
            },
            {
              say: 'It’s a high one.',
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
        { say: 'Jack of clubs. Earl looks at it for longer than it takes to read a jack.' },
        {
          who: 'earl',
          say: 'I’ve tried that on four beginners. You’re the first who got to the end.',
        },
        { who: 'earl', say: 'All right. Maybe I’m not wasting my coffee.' },
        { who: 'earl', say: 'Tonight you do it at the club. Every card, right up to the shuffle.' },
      ],
    },
  ],
} satisfies SceneScript;
