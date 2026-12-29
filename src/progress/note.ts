import { countToBetBy, type BetTable } from '../counting/bets.ts';
import { cardsLeft, trueCount } from '../counting/true-count.ts';
import type { BetGrade, Grade, InsuranceGrade, PlayGrade } from '../counting/grade.ts';
import type { Table } from '../engine/table.ts';
import type { Cents } from '../engine/money.ts';
import type { Aid } from './aids.ts';
import type { Question } from './count-check.ts';

/**
 * Whether the aid that answers a question was on the table when the player answered it: because they
 * asked for it, or because it's always there at the moment.
 */
export type Aided = 'no' | 'asked for' | 'always there';

/**
 * Something the player did that a report card is made from. They come in the order they happened,
 * so an aid that was asked for helped with whatever comes after it.
 */
export type Note =
  /**
   * `count` is the right one, of the kind the bet table goes by, from which the hand is dealt.
   * `canRaise` is whether they had enough for twice the smallest bet.
   */
  | { type: 'bet'; grade: BetGrade; count: number; canRaise: boolean; aided: Aided }
  | { type: 'insurance'; grade: InsuranceGrade; aided: Aided }
  | { type: 'play'; grade: PlayGrade; aided: Aided }
  /**
   * `extra` is one that doesn't come after a hand they've bet on: after sitting out, or on leaving.
   * `shown` is what they could read off the table until the question came, without asking.
   */
  | {
      type: 'count-check';
      question: Question;
      grade: Grade<number>;
      rightAnswers: readonly number[];
      extra: boolean;
      shown: readonly Aid[];
      aided: Aided;
    }
  | { type: 'aid-asked-for'; aid: Aid }
  /** The player had too little left for a bet, and took this much more. It isn't theirs. */
  | { type: 'bought-in'; cash: Cents };

/** The count that the next bet should go by: of the kind this bet table uses. */
export function countForBets(table: Table, running: number, { by }: BetTable): number {
  const count = countToBetBy(table, running);
  return by === 'true' ? trueCount(count, cardsLeft(table).inShoe) : count;
}
