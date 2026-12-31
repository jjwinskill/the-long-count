import type { SceneScript } from '../script.ts';

/**
 * Right after the player has had a deck against the clock. They may have been right or wrong, fast or
 * slow, or have skipped it, so nothing in it may say which.
 */
export default {
  title: 'Still here',
  panels: [
    {
      place: 'kitchenInMidMarch',
      shot: 'close',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        { say: 'Earl puts the deck back in its box, and his watch in his pocket.', about: 'earl' },
        {
          who: 'earl',
          say: 'I’ve put that deck in front of four beginners. You’re the first who’s still here.',
        },
        { who: 'earl', say: 'All right. Maybe I’m not wasting my coffee.' },
        { who: 'earl', say: 'Tonight you do it at the club. Every card, right up to the shuffle.' },
      ],
    },
  ],
} satisfies SceneScript;
