import type { SceneScript } from '../script.ts';

/**
 * Before the rule card at level 6. Earl can be in here: Gus has known him for decades, and lets him
 * stand around as long as he doesn't touch a card. So he and the player have never met, as in Hot
 * Springs. It's Las Vegas that keeps him out.
 */
export default {
  title: 'The first look at Reno',
  panels: [
    {
      place: 'reno',
      move: 'right',
      people: [{ who: 'gus', pose: 'lean', at: 72, facing: 'left' }],
      steps: [
        {
          say: 'Reno, the second week of April. No clocks, no windows, and nobody asks about your eye.',
        },
        { say: 'You go in first. Earl comes in two minutes later, and you’ve never met.' },
      ],
    },
    {
      place: 'reno',
      shot: 'medium',
      people: [
        { who: 'earl', pose: 'out', at: 34, facing: 'right', enters: 'left' },
        { who: 'gus', pose: 'stand', at: 66, facing: 'left' },
      ],
      steps: [
        { who: 'gus', say: 'Tackett. I heard you were dead.' },
        { who: 'earl', say: 'I heard that too. It was only Arkansas.' },
        {
          who: 'gus',
          say: 'You can have a drink, and you can stand around. You don’t touch a card.',
        },
        { who: 'earl', say: 'I’m retired, Gus. I only watch.' },
        { who: 'gus', say: 'That’s what everybody does in here.' },
      ],
    },
    {
      place: 'reno',
      shot: 'close',
      people: [{ who: 'earl', pose: 'out', at: 42, facing: 'right' }],
      steps: [
        {
          say: 'A minute later he’s at the slot machine next to yours, talking to the cherries.',
          about: 'earl',
        },
        {
          who: 'earl',
          say: 'That’s Gus Lindqvist. He’s polite to everybody, and he’s thrown out most of them.',
          about: 'gus',
        },
        {
          replies: [
            {
              say: 'He seems nice.',
              about: 'gus',
              then: [{ who: 'earl', say: 'He is. He’ll hold the door for you.', about: 'gus' }],
            },
            {
              say: 'Does he know about me?',
              about: 'gus',
              then: [
                { who: 'earl', say: 'Not yet. But he knows I never come alone.', about: 'gus' },
              ],
            },
            {
              say: 'You said every door here knows you.',
              then: [
                {
                  who: 'earl',
                  say: 'They do. In Vegas they shut it. In Reno they only count the spoons.',
                },
              ],
            },
          ],
        },
        { who: 'earl', say: 'Don’t play yet. Walk around, and read what’s printed on the felt.' },
      ],
    },
  ],
} satisfies SceneScript;
