import type { LessonScript } from '../script.ts';

/**
 * Level 7: what makes the pit boss look up, and the two quickest things to do about it. It's at the
 * level's own table, by the same rules. Nobody sees it who has switched him off.
 */
export default {
  title: 'Gus',
  who: 'lorraine',
  steps: [
    {
      part: 'why',
      deal: {
        other: '10 8',
        hand: '10 9',
        dealer: '7 10',
        plays: ['stand'],
        bets: { last: 1, now: 8 },
      },
      pit: 'elsewhere',
      say: 'You went from $25 to $200, and Gus looked up. How high could you go without that?',
      ask: 'pick',
      picks: [
        {
          name: '$50',
          right: true,
          say: '$50. Doubling your last bet is always safe, and right when the advice says more.',
        },
        {
          name: '$100',
          say: 'No, that’s four times your last bet. He looks up at more than twice.',
        },
      ],
      source: 'what-makes-a-pit-boss-look-up',
    },
    {
      part: 'show',
      say: 'So when the bet advice jumps, you don’t have to. Double now, and again next hand if the count’s still good.',
      source: 'what-makes-a-pit-boss-look-up',
    },
    {
      part: 'try',
      pit: 'on the phone',
      say: 'He’s on the phone, so small bets don’t help, and next you’re thrown out. Tip the dealer.',
      ask: 'lever',
      lever: 'tip',
      then: 'He hung up, because the dealer spoke up for you. Each tip does less than the last.',
      source: 'what-makes-a-pit-boss-look-up',
    },
    {
      part: 'try',
      pit: 'on the phone',
      say: 'He’s calling again. Order a drink, because counters don’t.',
      ask: 'lever',
      lever: 'drink',
      then: 'It’s free, but now a stranger talks to you for four hands. Keep counting.',
      source: 'what-makes-a-pit-boss-look-up',
    },
  ],
} satisfies LessonScript;
