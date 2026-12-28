import type { SceneScript } from '../script.ts';

/** After level 5. A draft: session 11 has the last word. */
export default {
  title: 'The last night in Hot Springs',
  panels: [
    {
      place: 'club',
      move: 'left',
      people: [
        { who: 'waitress', pose: 'stand', at: 20, facing: 'right' },
        { who: 'dub', pose: 'stand', at: 86, facing: 'left', enters: 'right' },
      ],
      steps: [
        { say: 'Saturday, March 28th. One last night, and then every table in town goes dark.' },
        {
          say: 'You’ve played it by the book since nine o’clock. Somebody has been reading along.',
        },
      ],
    },
    {
      place: 'club',
      shot: 'medium',
      people: [{ who: 'dub', pose: 'loom', at: 44, facing: 'right' }],
      steps: [
        { who: 'dub', say: 'Evening, {name}. Everybody treating you right?' },
        { who: 'dub', say: 'You play real steady. Most folks have a drink and hand it all back.' },
        {
          replies: [
            {
              say: 'Beginner’s luck.',
              then: [
                { who: 'dub', say: 'Luck goes up and down, friend. I’ve been watching yours.' },
              ],
            },
            {
              say: 'I was just leaving.',
              then: [{ who: 'dub', say: 'Isn’t that nice. I was just coming to help.' }],
            },
            {
              say: 'Is there a rule against it?',
              then: [{ who: 'dub', say: 'There’s a rule against whatever I’m looking at.' }],
            },
          ],
        },
      ],
    },
    {
      place: 'club',
      empty: true,
      move: 'still',
      people: [{ who: 'dub', pose: 'stand', at: 42, facing: 'right' }],
      steps: [
        { say: 'You look around. The band has gone home. So has everybody else.' },
        {
          who: 'dub',
          say: 'Let me show you out the back. It’s quieter.',
          doing: { dub: 'door' },
        },
      ],
    },
    {
      place: 'alley',
      people: [
        { who: 'dub', pose: 'stand', at: 32, facing: 'right' },
        { who: 'heavy', pose: 'stand', at: 70, facing: 'left', enters: 'right' },
      ],
      steps: [
        { say: 'It is quieter.' },
        { who: 'dub', say: 'Nothing personal. Town’s closing, and I like to leave a place tidy.' },
        {
          who: 'dub',
          say: 'I hear you’re a counter, {name}. So count.',
          doing: { heavy: 'swing' },
        },
      ],
    },
    {
      place: 'alley',
      shot: 'close',
      people: [{ who: 'heavy', pose: 'swing', at: 56, facing: 'left' }],
      steps: [{ say: 'One.' }, { say: 'Two.' }],
    },
    {
      place: 'dark',
      move: 'still',
      steps: [{ say: 'After that you lose your place.' }],
    },
    {
      place: 'kitchenInApril',
      people: [{ who: 'earl', pose: 'listen', at: 60, facing: 'left' }],
      steps: [
        { say: 'Four days later. You can nearly bend.' },
        { who: 'earl', say: 'You look like a dropped pie. Hush. Listen to this.' },
        {
          voice: 'The radio',
          say: 'Las Vegas hotels say they’ll limit splitting and doubling at blackjack. The trouble, they say, is too many winners.',
        },
        { who: 'earl', say: 'Well? What do you make of that?' },
        {
          replies: [
            {
              say: 'It sounds like we’re finished.',
              then: [{ who: 'earl', say: 'Finished? Nobody bolts the door to keep out a sheep.' }],
            },
            {
              say: 'It sounds like they’re scared.',
              then: [{ who: 'earl', say: 'Scared stiff. Of arithmetic.' }],
            },
          ],
        },
        {
          say: 'It takes you a moment to place the noise. Earl is laughing.',
          doing: { earl: 'laugh' },
        },
        { who: 'earl', say: 'Pack a bag, {name}. Reno hasn’t heard the news yet.' },
      ],
    },
  ],
} satisfies SceneScript;
