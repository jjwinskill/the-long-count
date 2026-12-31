import type { Rank } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import type { Money } from '../../progress/levels.ts';
import type { PersonId } from '../../story/art/people/index.ts';

/**
 * How a lesson is written: plain data, like a scene, with nothing in it that runs.
 * `docs/development.md` has a guide, and `problems.ts` checks every lesson there is.
 */
export interface LessonScript {
  /** What it's about, in a word or two. It's over the words the whole time. */
  title: string;
  /** Who's teaching. Earl if left out. */
  who?: PersonId;
  /**
   * At Earl's kitchen table, before going out, and what's played for there. At the level's own table
   * if left out.
   */
  kitchen?: Money;
  /** In Lorraine's motel room in Reno, for the level's own bets. */
  motel?: true;
  steps: readonly StepScript[];
}

/** Every lesson has all three, in this order. */
export const PARTS = ['why', 'show', 'try'] as const;
export type Part = (typeof PARTS)[number];

interface Words {
  /** Null outside a lesson, such as for the hand to try on a rule card. */
  part: Part | null;
  /** Two short sentences at the most. That goes for everything that's said in a lesson. */
  say: string;
  /**
   * The section of docs/research/counting-math.md that what's said here comes from, as in a link to
   * it, or several. Null for a step that says nothing about the game.
   */
  source: string | readonly string[] | null;
  /**
   * What it teaches, so that a test can hold it against every chart there is. Whatever is said to be
   * done "against a 4, 5 or 6" has to be in here too.
   */
  teaches?: readonly Rule[];
  /** Deals a new hand. Without it, whatever is on the table stays there. */
  deal?: Deal;
  /** The dealer clears the table and shuffles. */
  shuffles?: true;
  /** Writes on every card what it counts. */
  cardValues?: true;
  /** Shows what to bet at each count, from the level's own table. */
  betTable?: true;
  /** Shows this many decks left, also half ones, whatever is left at this table, with the running count beside them. */
  decks?: number;
  /** The running count that's shown. What the cards so far come to if left out. */
  count?: number;
  /** Writes on each deck its share of the count. Only where that comes out even. */
  shares?: true;
}

/** Cards by their ranks, in the order they're dealt. */
export interface Deal {
  /** The player's two, as in `'10 6'`. */
  hand: string;
  /** The dealer's: the one that shows, then the one that's face down. */
  dealer: string;
  /** Every card after that, for everybody. */
  next?: string;
  /** Somebody beside the player, by their first two cards. They go first, and play by the chart. */
  other?: string;
  /** From what's left of the deck after the hand before this one. So the count goes on. */
  sameDeck?: true;
  /** What the player does before anybody is asked anything. */
  plays?: readonly Play[];
  /** Stops right before the dealer takes a card, for the player to say which. */
  holds?: true;
}

export type StepScript =
  TellScript | PlayScript | PickScript | CallScript | CountScript | TrueCountScript | BetScript;

/** Something to know, and a button to go on. */
export type TellScript = Words & { ask?: undefined };

/** A hand to play, with the same buttons as at the table. It's played to its end after that. */
export type PlayScript = Words & {
  ask: 'play';
  right: Play | 'no insurance';
  /** After any other button. The player can try again. */
  wrong: string;
  /** Once the hand is over. */
  then: string;
};

/** Two to four answers to pick from. */
export type PickScript = Words & {
  ask: 'pick';
  picks: readonly Pick[];
  /** All of them have to be tried, in any order. Then none is wrong. */
  all?: true;
};

export interface Pick {
  /** What's on the button. */
  name: string;
  /** Draws the card on it instead. The name is still what a screen reader says. */
  card?: Rank;
  right?: true;
  say: string;
  /** For a hand that holds: the cards that come if this is picked. */
  next?: string;
}

/** The hand is dealt one card at a time, and the player says what each one counts. */
export type CallScript = Words & {
  ask: 'each card';
  /** After a wrong answer, by what the card counts. */
  wrong: { plus: string; zero: string; minus: string };
  then: string;
};

/**
 * The running count, on the number strip or typed, as at the table. What's right isn't written here:
 * it's what the cards come to that have been seen since the shuffle. After a wrong answer, every card
 * says what it counts.
 */
export type CountScript = Words & {
  ask: 'count';
  wrong: string;
  then: string;
};

/**
 * The true count, on the strip or typed, from the running count and the decks left that are shown.
 * What's right is what the game's own division comes to.
 */
export type TrueCountScript = Words & {
  ask: 'true count';
  decks: number;
  count: number;
  wrong: string;
  then: string;
};

/**
 * A bet on the next hand, with chips. What's right isn't written here either: it's what the level's
 * bet table says at the count that's shown, divided by the decks that are shown if it goes by the
 * true count.
 */
export type BetScript = Words & {
  ask: 'bet';
  /** After a bet that's too small. Left out where the smallest is right. */
  low?: string;
  /** After one that's too big. */
  high: string;
  then: string;
};

/** Something that's true for a number of hands against a number of dealer cards. */
export interface Rule {
  /** `'hard 13-16'`, `'soft 17'` or `'pair 8'`, by what they're worth. An ace is 11. */
  hands: string;
  /** `'2-6'` or `'9-10'`. An ace is 11. */
  against: string;
  /** What's right, or what never is. */
  play: Play | `not ${Play}`;
}
