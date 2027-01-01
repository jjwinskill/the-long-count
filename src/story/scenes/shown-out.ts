import type { SceneScript } from '../script.ts';

/**
 * After level 8, for everybody who passes it: the second ejection. It happens whether or not the pit
 * boss was switched off at the table, and whatever the player won or lost. So what gives them away is
 * the one thing that everybody has done by then: they look at the tray.
 *
 * Nobody in there knows Lorraine. She could leave, and doesn't. It means something, and nobody says
 * what: she still believes what she believed before.
 */
export default {
  title: 'Shown out of Reno',
  panels: [
    {
      place: 'reno',
      move: 'left',
      people: [
        { who: 'lorraine', pose: 'sit', at: 28, facing: 'right' },
        { who: 'gus', pose: 'lean', at: 76, facing: 'left' },
      ],
      steps: [
        {
          say: 'Past four in the morning. Whoever’s still here has nowhere better to be.',
        },
        {
          say: 'Lorraine is two tables away with a drink. In here, nobody has ever seen the two of you talk.',
        },
      ],
    },
    {
      place: 'reno',
      shot: 'medium',
      people: [{ who: 'gus', pose: 'stand', at: 44, facing: 'right' }],
      steps: [
        { who: 'gus', say: 'Good morning, {name}. I’ve been admiring you.' },
        {
          who: 'gus',
          say: 'People in here look at their cards. Or they look at their chips. You look at the tray.',
        },
        {
          who: 'gus',
          say: 'It isn’t cheating. I want to be fair about that. It’s only arithmetic.',
        },
        {
          replies: [
            {
              say: 'I was looking for a clock.',
              then: [{ who: 'gus', say: 'We don’t have one. That’s on purpose.' }],
            },
            {
              say: 'Is there a rule against looking?',
              then: [
                { who: 'gus', say: 'None. There’s a telephone, though, and it rings upstairs.' },
              ],
            },
            {
              say: 'I don’t know what you mean.',
              then: [{ who: 'gus', say: 'That’s good. Say it just like that upstairs.' }],
            },
          ],
        },
      ],
    },
    {
      place: 'reno',
      people: [
        { who: 'gus', pose: 'phone', at: 30, facing: 'right' },
        { who: 'heavy', pose: 'stand', at: 68, facing: 'left', enters: 'right' },
      ],
      steps: [
        {
          say: 'Somebody has come down from upstairs. He isn’t polite, and he’s between you and the door.',
          about: 'heavy',
        },
        {
          who: 'gus',
          say: 'He’d like to hear who taught you. It’s a small room with no window, and he’s got all day.',
          about: 'heavy',
        },
        {
          say: 'Lorraine could finish her drink and walk out the front. Nobody would even look up.',
          about: 'lorraine',
        },
        { say: 'She puts it down.', about: 'lorraine' },
      ],
    },
    {
      place: 'reno',
      shot: 'medium',
      on: 'lorraine',
      people: [
        { who: 'lorraine', pose: 'stand', at: 36, facing: 'right', enters: 'left' },
        { who: 'gus', pose: 'stand', at: 62, facing: 'left' },
      ],
      steps: [
        {
          who: 'lorraine',
          say: 'I’ve been counting your cards since May, Gus. And nobody’s thrown me out. I’m hurt.',
        },
        { who: 'gus', say: 'You too, ma’am?', to: 'lorraine' },
        {
          who: 'lorraine',
          say: 'So take us both upstairs, and hear how loud I get. Or we all say good night at the door.',
        },
        { say: 'Gus looks at the room. It isn’t empty enough.' },
        { who: 'gus', say: 'I’ve always been fond of the door.' },
        {
          say: 'He holds it himself. “You’ve both got good heads,” he says. “Keep them out of here.”',
          about: 'gus',
        },
      ],
    },
    {
      place: 'motel',
      shot: 'close',
      people: [{ who: 'lorraine', pose: 'stand', at: 60, facing: 'left' }],
      steps: [
        {
          say: 'That was the best room in Reno. Until tonight, nobody in it knew that she could count.',
          about: 'lorraine',
        },
        {
          replies: [
            {
              say: 'You could have walked out.',
              then: [
                { who: 'lorraine', say: 'I know. I thought about it all the way to your table.' },
              ],
            },
            {
              say: 'Thank you.',
              then: [{ who: 'lorraine', say: 'Don’t. I was having a nice evening.' }],
            },
            {
              say: 'Why did you do that?',
              then: [
                { who: 'lorraine', say: 'Ask me when I’ve slept. I’ll have thought of something.' },
              ],
            },
          ],
        },
        { who: 'lorraine', say: 'I know, we shook on it. I still say it was you, {name}.' },
        { who: 'lorraine', say: 'But that’s mine to be mad about. It isn’t theirs.' },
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
          who: 'earl',
          say: 'By breakfast every room in Reno will have heard. Up at Lake Tahoe there’s a whole street that hasn’t.',
        },
        {
          who: 'earl',
          say: 'And when you’re done up there, there’s only one town left. I’m not allowed in that one.',
        },
      ],
    },
  ],
} satisfies SceneScript;
