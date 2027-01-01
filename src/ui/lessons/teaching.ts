import type { Card, Rank } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
import type { Cents } from '../../engine/money.ts';
import type { Lever, Stage as PitStage } from '../../heat/heat.ts';
import type { Question, Strip } from '../../progress/count-check.ts';
import type { PersonId } from '../../story/art/people/index.ts';
import type { Part } from './script.ts';

/** Everything the page shows of a lesson, or of the test before the first one. */
export interface TeachingView {
  who: PersonId;
  title: string;
  /** Null outside a lesson. */
  part: Part | null;
  /** How far along it is, from 0, and how many steps there are. */
  at: number;
  of: number;
  words: string;
  /** Whether that's an answer to something the player got right or wrong. */
  sign: 'right' | 'wrong' | null;
  keys: Keys;
  /** Whether the cards have landed. Until then nothing can be pressed. */
  ready: boolean;
  cardValues: boolean;
  /** The running count, where the player is asked to go by it. */
  running: number | null;
  /** The decks left to look at, and what's written on each of them. */
  decks: { left: number; share: number | null } | null;
  /** What to bet at each count, one line for each. */
  bets: readonly BetLine[] | null;
  /** The true count that the hand on the table is played by. */
  trueCount: number | null;
  /** The plays that go by the count, one line for each. */
  countPlays: readonly CountPlayLine[] | null;
  /** Marks beside the discard tray, each for so many decks in it. */
  trayMarks: readonly number[] | null;
  /** The pit boss, where there's one to do something about. */
  pit: { stage: PitStage; words: string; chatter: string | null } | null;
  /** How each part of the test went. */
  score: readonly Score[] | null;
}

/** What there is to press. */
export type Keys =
  | { type: 'next'; name: string }
  /** Why each can't be pressed, or null where it can. */
  | { type: 'play'; whyNot: Readonly<Record<Play, string | null>> }
  | { type: 'insurance'; whyNot: Readonly<Record<'take' | 'decline', string | null>> }
  | { type: 'pick'; picks: readonly PickKey[] }
  /** The card that's asked about, such as "The 6 of hearts". */
  | { type: 'value'; card: string; tried: readonly number[] }
  | { type: 'count'; question: Question; strip: Strip }
  /** All four of the levers, and what a tip costs. Only the one that's asked for can be pulled. */
  | { type: 'lever'; whyNot: Readonly<Record<Lever, string | null>>; tip: Cents }
  /** What's on the table for the next hand, and the most that can be. */
  | { type: 'bet'; bet: Cents; most: Cents };

export interface PickKey {
  name: string;
  card: Rank | null;
  whyNot: string | null;
}

/** "+1" and "$10", as they are in the bet table. */
export interface BetLine {
  count: string;
  bet: string;
}

/** "16 against a 10" and "0", for standing from there on. */
export interface CountPlayLine {
  hand: string;
  from: string;
}

export interface Score {
  name: string;
  right: number;
  of: number;
  /** Whether that's good enough. Only all of them is, if left out. */
  enough?: boolean;
}

/** Whoever is running it. The page only shows its view, and hands on what's pressed. */
export interface Teaching {
  readonly view: TeachingView;
  readonly subscribe: (listener: () => void) => () => void;
  next(): void;
  play(play: Play): void;
  insure(take: boolean): void;
  pick(index: number): void;
  call(value: number): void;
  /** The count that's asked for, as the player has it. */
  count(answer: number): void;
  /** One more chip on the next bet, or none at all. */
  addChip(chip: Cents): void;
  clearBet(): void;
  /** The bet is what the player wants it to be. */
  bet(): void;
  /** Does something about the pit boss. */
  pull(lever: Lever): void;
  /** Somebody who can't wait has tapped the table. */
  hurry(): void;
}

/** What only lessons show. */
export const ONLY_CARDS = {
  decks: null,
  bets: null,
  trueCount: null,
  countPlays: null,
  trayMarks: null,
  pit: null,
} as const satisfies Partial<TeachingView>;

/** Insurance can be taken and turned down. */
export const BOTH = { take: null, decline: null } as const;

/** A button that has been tried, and wasn't right. */
export const TRIED = 'You tried that one.';

/** What the word on a card is in a sentence: "an 8", "a king". */
export function cardName({ rank }: Pick<Card, 'rank'>): string {
  const names: Partial<Record<Rank, string>> = { A: 'ace', K: 'king', Q: 'queen', J: 'jack' };
  const name = names[rank] ?? rank;
  return `${/^[a8]/.test(name) ? 'an' : 'a'} ${name}`;
}
