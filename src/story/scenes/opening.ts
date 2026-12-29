import type { SceneScript } from '../script.ts';

/** Before level 1. The first two minutes of the game, so it sets the tone for the rest. */
export default {
  title: 'Earl’s kitchen, March 1964',
  panels: [
    {
      place: 'kitchen',
      move: 'right',
      steps: [
        { say: 'Hot Springs, Arkansas. The first week of March, 1964.' },
        {
          say: 'The barber gave you an address and some advice. Don’t touch the cards till you’re told.',
        },
      ],
    },
    {
      place: 'kitchen',
      people: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
      steps: [
        { who: 'earl', say: 'You’re late.' },
        { who: 'earl', say: 'Sit. Mind the chair, it bites.' },
        { who: 'earl', say: '{name}. That’s what you’re going with?' },
        {
          replies: [
            {
              say: 'It’s my name.',
              then: [{ who: 'earl', say: 'Good. I’d hate to teach the wrong stranger.' }],
            },
            {
              say: 'For now.',
              then: [
                {
                  who: 'earl',
                  say: 'Good answer. You’ll want a few of those, where we’re going.',
                },
              ],
            },
            {
              say: 'And who are you?',
              then: [
                {
                  who: 'earl',
                  say: 'Earl Tackett. I used to deal cards for a living. Now I just deal cards.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      place: 'kitchen',
      shot: 'medium',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        {
          who: 'earl',
          say: 'Thirty-one years I stood behind a table. I’ve seen folks lose a farm and say thank you.',
        },
        {
          who: 'earl',
          say: 'Then Royce Calloway told me to cheat a schoolteacher from Tulsa. I said no.',
        },
        {
          who: 'earl',
          say: 'I haven’t worked a day in Las Vegas since. He saw to that.',
          about: 'calloway',
        },
      ],
    },
    {
      place: 'kitchen',
      shot: 'close',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        {
          who: 'earl',
          say: 'There’s a way to beat that game, {name}. No tricks. Just arithmetic.',
        },
        { who: 'earl', say: 'Every door in Nevada knows my face. Nobody’s ever seen yours.' },
        { who: 'earl', say: 'It’s slow, it’s dull, and it works. You any good at slow and dull?' },
        {
          replies: [
            {
              say: 'I’ve been told.',
              then: [{ who: 'earl', say: 'Then you’ve got a gift. Most people only have charm.' }],
            },
            {
              say: 'Not even a little.',
              then: [
                {
                  who: 'earl',
                  say: 'Honest. That’s no use at a table, but it’s nice to see.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      place: 'kitchen',
      move: 'still',
      people: [{ who: 'earl', pose: 'deal', at: 48, facing: 'right' }],
      steps: [
        { who: 'earl', say: 'First, show me you can play a hand without hurting yourself.' },
        { who: 'earl', say: 'We’ll play for matchsticks. You can’t afford money yet.' },
      ],
    },
  ],
} satisfies SceneScript;
