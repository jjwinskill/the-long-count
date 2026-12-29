/**
 * Virgil Toomey deals at the club in Hot Springs, and he talks while he does it. It's friendly, and
 * it's in the way: counting while somebody talks is part of what those levels practice. So there are
 * no numbers in it on the first night, a few at the next level, and more on the last night.
 *
 * None of it knows anything about the game. It never says a word about cards, bets, hands or the
 * count, or whether anything was right, and `dealer-words.test.ts` reads all of it for that.
 */

export interface Talk {
  /** Who's dealing. */
  name: string;
  /** What's said when the player sits down for the first time at a level, and on any other try. */
  hello: string;
  again: string;
  /** While a hand is dealt, one at a time, in any order. Each is said once before any comes back. */
  lines: readonly string[];
  /** While shuffling. */
  shuffling: readonly string[];
}

/** So much of it fits beside the table on a phone. */
export const LONGEST_TALK = 58;

const VIRGIL = {
  name: 'Virgil',
  again: 'Back already? Good. I hate a quiet table.',
  shuffling: [
    'Don’t mind me. I hum when I do this.',
    'This is all the exercise I get.',
    'My wrists used to be better looking.',
    'One second. They like it neat.',
    'I could do this asleep. I have.',
  ],
};

/** By level. A table that isn't here has a dealer who says nothing. */
export const TALK: Readonly<Partial<Record<number, Talk>>> = {
  3: {
    ...VIRGIL,
    hello: 'Evening. I’m Virgil. I talk. It’s a condition.',
    lines: [
      'You been to the baths yet? You come out like a noodle.',
      'That’s a palm tree. In Arkansas. I water it myself.',
      'I had a dog that could open doors. Never closed them.',
      'My neighbor sells shoes. Nobody should be that happy.',
      'They let me pick the lamp. Nice lamp, isn’t it?',
      'Somebody left an umbrella here at Christmas. It’s waiting.',
      'The band only knows slow ones. I’ve asked.',
      'My wash is out on the line. I can feel it raining.',
      'I’ve never seen the ocean. I hear it’s more of the same.',
      'Don’t eat the olives. That’s all I’ll say.',
      'I wanted to be a pilot. I don’t like heights, though.',
      'My cousin married a dentist. Beautiful family. Smiles a lot.',
      'If the door squeaks, that’s just the door.',
      'I sing in church. They’ve asked me to do it quietly.',
      'You ever try to fold a road map? In a car? In the rain?',
      'The cook’s in a mood. Order the soup. Trust me on the soup.',
    ],
  },
  4: {
    ...VIRGIL,
    hello: 'You came back! I saved your seat. Nobody wanted it.',
    lines: [
      'There were nine of us at home. I was number seven. I think.',
      'My bus is the eleven-forty. It’s never been eleven-forty.',
      'Two sugars, I said. Two. Look at this coffee.',
      'There are eight steps to the cellar. I found the ninth.',
      'Four kids and one bathroom. That’s why I work nights.',
      'I’m on my third umbrella this year, and it’s only March.',
      'They’ve painted this room five times. Always green.',
      'My feet quit at midnight. The rest of me goes till three.',
      'You take the baths twice, you sleep for two days.',
      'I know two songs on the piano. They’re the same song.',
      'Somebody tipped me a button once. Four holes. Nice button.',
      'It’s half past something. That clock’s been wrong since June.',
      'My cousin drove here from Tulsa in six hours. In reverse.',
      'I weigh what I did at twenty. With one foot on the floor.',
      'I’ve worked here nine years. They still call me Vernon.',
      'We had seven cats once. We only ever wanted three.',
    ],
  },
  5: {
    ...VIRGIL,
    hello: 'Last night in town. I shined my shoes and everything.',
    again: 'One more time, then. Nobody’s turned the lights off yet.',
    lines: [
      'Tomorrow they put sheets on all of this.',
      'Tomorrow’s Easter. Some egg.',
      'What do you do with four hundred ashtrays?',
      'Nine years of nights. What do people do at nine o’clock?',
      'Eleven tables. By Monday it’s eleven picnic tables.',
      'The band’s playing all twelve songs they know.',
      'They say sixteen people own this place. None of them came.',
      'A dollar forty an hour to paint fences. I asked.',
      'Somebody took nine of our glasses. As a souvenir, sure.',
      'I asked for one of the lanterns. They said make an offer.',
      'See that gray cat? Six years old. Needs a home by midnight.',
      'My cousin has a car wash in Tulsa. Three brushes. So.',
      'They had me number the chairs. Two hundred and eight.',
      'My first night here I fell down those five steps. Twice.',
      'I’m keeping the lamp. They owe me for seven Christmases.',
      'Ten years from now nobody’ll believe there was a palm tree.',
    ],
  },
};
