import { blackjackWins } from '../../engine/money.ts';
import type { Rules } from '../../engine/rules.ts';
import { LEVELS, type AnyLevel, type Place } from '../../progress/levels.ts';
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

const DOUBLE_ON = {
  'any-two-cards': 'Double on any first two cards',
  '10-or-11': 'Double only on 10 or 11',
} as const;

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
      rule: DOUBLE_ON[doubleOn],
      why: anyTwo
        ? 'Your 9s, and your hands with an ace, can be doubled here. That helps you.'
        : 'You can’t double a 9 here, or a hand with an ace. That helps the house.',
    },
    {
      rule: DECKS[decks],
      why: `It’s shuffled when ${howFar(rules)} is out. Then your count starts at zero again.`,
    },
  ];
}

/**
 * Whoever learned the chart at Earl's knows when to double a 9 or a hand with an ace. This is what to
 * do there where neither can be doubled.
 */
const INSTEAD_OF_DOUBLING: HouseRule = {
  rule: 'Where you’d have doubled',
  why: 'Take a card with a 9, and with an ace and a 2 through 6. With an ace and a 7, stand.',
};

/**
 * What's on the card, page by page: what's new in this place, and its rules. Whoever comes from a town
 * with other rules gets only what has changed since, and one page that says that the rest hasn't.
 */
export function rulePages(level: AnyLevel): HouseRule[] {
  const news = WHATS_NEW[level.place] ?? [];
  const rules = mainRules(level);
  const last = LEVELS.find((one) => one.level === level.level - 1);
  if (!last || last.rules === level.rules) return [...news, ...rules];
  const before = mainRules(last).map(({ rule }) => rule);
  const pages = rules.flatMap((page): HouseRule[] => {
    if (before.includes(page.rule)) return [];
    if (page.rule !== DOUBLE_ON['10-or-11']) return [page];
    return [page, INSTEAD_OF_DOUBLING];
  });
  if (level.rules.doubleAfterSplit !== last.rules.doubleAfterSplit) {
    pages.push(afterSplit(level.rules));
  }
  const same = rules.map(({ rule }) => rule).filter((rule) => before.includes(rule));
  return [...news, ...pages, theSame(same)];
}

const afterSplit = ({ doubleAfterSplit }: Rules): HouseRule =>
  doubleAfterSplit
    ? {
        rule: 'Double after a split too',
        why: 'Split a pair, and each of the two hands can be doubled. That helps you.',
      }
    : {
        rule: 'No doubling after a split',
        why: 'Split a pair, and neither of the two hands can be doubled. That helps the house too.',
      };

/** "Blackjack pays 3 to 2, and the dealer hits soft 17." */
const theSame = (rules: readonly string[]): HouseRule => ({
  rule: 'The rest is the same',
  why: `${rules.join(', and ').replaceAll(', and The', ', and the')}. It’s all behind the settings button at the table.`,
});

/** All of them, in a line each, for somebody who's in the middle of playing. */
export function allRules(table: RuledTable): string[] {
  const { rules, smallestBet, money } = table;
  const [blackjack, soft17, double] = mainRules(table);
  return [
    `${blackjack!.rule}, and insurance 2 to 1.`,
    `${soft17!.rule}.`,
    `${double!.rule}, ${rules.doubleAfterSplit ? 'after a split too' : 'and never after a split'}.`,
    'Split up to four hands. Aces split once, one card each.',
    `${DECKS[rules.decks]}, shuffled when ${howFar(rules)} is out.`,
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
  reno: [
    {
      rule: 'A bigger, faster room',
      why: 'Every bet is $25 or more. The dealer goes faster, and nobody stops to chat.',
    },
  ],
};
