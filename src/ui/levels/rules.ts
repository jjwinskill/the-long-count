import { blackjackWins } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import type { AnyLevel, Place } from '../../progress/levels.ts';
import { moneyText } from '../../table/words.ts';

/**
 * The rules of a table in plain words. They're made from the rules that the engine plays by, so what
 * the player reads is what happens. `rules.test.ts` plays them out.
 */

/** One rule of the house, in a few words, and why anybody should care. Two short sentences at most. */
export interface HouseRule {
  rule: string;
  why: string;
}

/** What the rules are made from: a level, or a table in Free Play. */
export type RuledTable = Pick<AnyLevel, 'rules' | 'smallestBet' | 'money'>;

const DECKS = { 1: 'One deck', 2: 'Two decks', 4: 'Four decks', 6: 'Six decks' } as const;

/** How much of the shoe is dealt, the way people say it. */
function howFar({ dealtBeforeShuffle: part }: Rules): string {
  if (part > 0.7) return 'about three quarters';
  return part > 0.6 ? 'about two thirds' : 'a bit more than half';
}

/** What's on the rule card, in this order: the ones that change what the player does or wins. */
export function mainRules({ rules, smallestBet, money }: RuledTable): HouseRule[] {
  const { decks, dealerHitsSoft17, doubleOn, blackjackPays } = rules;
  const amount = (cents: number) => moneyText(cents, money);
  const wins = blackjackWins(smallestBet, blackjackPays);
  const anyTwo = doubleOn === 'any-two-cards';
  return [
    {
      rule: `Blackjack pays ${blackjackPays.replaceAll('-', ' ')}`,
      why: `You win ${amount(wins)} on a ${amount(smallestBet)} bet. The dealer’s blackjack only takes your ${amount(smallestBet)}.`,
    },
    {
      rule: `The dealer ${dealerHitsSoft17 ? 'hits' : 'stands on'} soft 17`,
      why: `That’s a 17 with an ace that counts as 11. It helps ${dealerHitsSoft17 ? 'the house' : 'you'} a little.`,
    },
    {
      rule: anyTwo ? 'Double on any first two cards' : 'Double only on 10 or 11',
      why: `Your 9s, and your hands with an ace, ${anyTwo ? 'can' : 'can’t'} be doubled here. That helps ${anyTwo ? 'you' : 'the house'}.`,
    },
    {
      rule: DECKS[decks],
      why: `It’s shuffled once ${howFar(rules)} is out. Then your count starts at zero again.`,
    },
  ];
}

/** All of them, in a line each, for somebody who's in the middle of playing. */
export function allRules(table: RuledTable): string[] {
  const { rules, smallestBet, money } = table;
  const [blackjack, soft17, double] = mainRules(table);
  return [
    `${blackjack!.rule}, and insurance 2 to 1.`,
    `${soft17!.rule}.`,
    `${double!.rule}, ${rules.doubleAfterSplit ? 'after a split too' : 'and never after a split'}.`,
    'Split up to four hands. Aces split once, one card each.',
    `${DECKS[rules.decks]}, shuffled once ${howFar(rules)} is out.`,
    `Bet ${moneyText(smallestBet, money)} or more. There’s no limit.`,
  ];
}

/**
 * What's new on arriving in a place, before its rules. Only what's really different: the club plays by
 * the same rules as Earl.
 */
export const WHATS_NEW: Readonly<Partial<Record<Place, readonly HouseRule[]>>> = {
  club: [
    {
      rule: 'Same rules, real money',
      why: 'It all works the way it did at Earl’s. But these are dollars, and they’re yours.',
    },
    {
      rule: 'What’s new',
      why: 'Somebody plays beside you, so there’s more to count. And the cards don’t wait for a tap.',
    },
  ],
};
