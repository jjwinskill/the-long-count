import { findLevel, type AnyLevel, type Place } from '../../progress/levels.ts';
import type { LessonScript } from './script.ts';

/** What the page needs to know about the table that something is taught at. */
export type TaughtAt = Pick<AnyLevel, 'rules' | 'smallestBet' | 'betTable' | 'money'> & {
  /** Nobody plays for real in the motel, so no level is there. */
  place: Place | 'motel';
};

/** The table that a lesson is taught at: the level's own, or one where nobody else is listening. */
export function tableFor(
  { kitchen, motel }: Pick<LessonScript, 'kitchen' | 'motel'>,
  level: AnyLevel,
): TaughtAt {
  const { rules, smallestBet, betTable, money, place } = level;
  const own: TaughtAt = { rules, smallestBet, betTable, money, place };
  if (motel) return { ...own, place: 'motel' };
  if (!kitchen) return own;
  return {
    ...own,
    place: 'kitchen',
    money: kitchen,
    smallestBet: kitchen === 'matchsticks' ? findLevel(1).smallestBet : smallestBet,
  };
}
