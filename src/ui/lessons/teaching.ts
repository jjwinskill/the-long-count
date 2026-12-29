import type { Card, Rank } from '../../engine/card.ts';
import type { Play } from '../../engine/events.ts';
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
  /** How each part of the test went. */
  score: readonly Score[] | null;
}

/** What there is to press. */
export type Keys =
  | { type: 'next'; name: string }
  /** Why each can't be pressed, or null where it can. */
  | { type: 'play'; whyNot: Readonly<Record<Play, string | null>> }
  | { type: 'insurance'; whyNot: string | null }
  | { type: 'pick'; picks: readonly PickKey[] }
  | { type: 'value'; tried: readonly number[] };

export interface PickKey {
  name: string;
  card: Rank | null;
  whyNot: string | null;
}

export interface Score {
  name: string;
  right: number;
  of: number;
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
  /** Somebody who can't wait has tapped the table. */
  hurry(): void;
}

/** A button that has been tried, and wasn't right. */
export const TRIED = 'You tried that one.';

/** What the word on a card is in a sentence: "an 8", "a king". */
export function cardName({ rank }: Pick<Card, 'rank'>): string {
  const names: Partial<Record<Rank, string>> = { A: 'ace', K: 'king', Q: 'queen', J: 'jack' };
  const name = names[rank] ?? rank;
  return `${/^[a8]/.test(name) ? 'an' : 'a'} ${name}`;
}
