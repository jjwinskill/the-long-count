import type { SceneScript } from '../script.ts';

/**
 * Before the lessons at level 8. They agree to stop, and not that anybody was wrong: each of them
 * still says that it was the other one. Earl only knows that it's cold in here. He also has a promise
 * to keep, from the lesson about insurance at level 1.
 */
export default {
  title: 'The truce',
  panels: [
    {
      place: 'motel',
      people: [
        { who: 'earl', pose: 'out', at: 30, facing: 'right' },
        { who: 'lorraine', pose: 'sit', at: 62, facing: 'left' },
      ],
      steps: [
        {
          say: 'The Fourth of July. Somebody has been setting off firecrackers behind the ice machine since noon.',
        },
        {
          who: 'earl',
          say: 'I’ve worked with people who couldn’t stand each other. Most of them were married.',
        },
        {
          who: 'earl',
          say: 'I don’t know what it is with you two, and I’m not asking. But you can’t count through it.',
        },
        {
          say: 'Then he goes to see about some ice. Nobody needs that much ice.',
          about: 'earl',
        },
      ],
    },
    {
      place: 'motel',
      shot: 'close',
      people: [{ who: 'lorraine', pose: 'stand', at: 60, facing: 'left' }],
      steps: [
        { who: 'lorraine', say: 'He’s right. Don’t tell him.', about: 'earl' },
        {
          who: 'lorraine',
          say: 'All spring I’ve waited for you to pull something, {name}. It’s wearing me out.',
        },
        {
          replies: [
            {
              say: 'I was watching you too.',
              then: [{ who: 'lorraine', say: 'I know. You’re about as subtle as a brass band.' }],
            },
            {
              say: 'So you trust me now?',
              then: [
                {
                  who: 'lorraine',
                  say: 'No. I trust your arithmetic. It’s the only part of you I can check.',
                },
              ],
            },
            {
              say: 'And what did I pull?',
              then: [
                { who: 'lorraine', say: 'Nothing yet. I said I’m tired. I didn’t say I’m done.' },
              ],
            },
          ],
        },
        {
          who: 'lorraine',
          say: 'So here’s the deal. Until we’re through with Nevada, not one word about St. Louis.',
        },
        {
          who: 'lorraine',
          say: 'I still say it was you. You still say it was me. That’ll keep till Christmas.',
        },
        {
          say: 'She holds out her hand, for the first time in four years. You shake on it.',
          about: 'lorraine',
        },
      ],
    },
    {
      place: 'motel',
      people: [
        { who: 'earl', pose: 'out', at: 28, facing: 'right', enters: 'left' },
        { who: 'lorraine', pose: 'sit', at: 60, facing: 'left' },
      ],
      steps: [
        {
          who: 'lorraine',
          say: 'Now sit. There are five plays where the chart’s wrong and the count is right.',
        },
        {
          who: 'earl',
          say: 'The first one’s mine. I told you something once about insurance, and I have to take it back.',
        },
      ],
    },
  ],
} satisfies SceneScript;
