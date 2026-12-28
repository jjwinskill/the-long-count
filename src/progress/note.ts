import type { BetGrade, Grade, InsuranceGrade, PlayGrade } from '../counting/grade.ts';
import type { Aid } from './aids.ts';
import type { Question } from './count-check.ts';

/**
 * Something the player did that a report card is made from. They come in the order they happened,
 * so an aid that was asked for helped with whatever comes after it.
 */
export type Note =
  | { type: 'bet'; grade: BetGrade }
  | { type: 'insurance'; grade: InsuranceGrade }
  | { type: 'play'; grade: PlayGrade }
  | { type: 'count-check'; question: Question; grade: Grade<number> }
  | { type: 'aid-asked-for'; aid: Aid };
