import { gradeBet, gradeInsurance, gradePlay } from '../../counting/grade.ts';
import { between, decision, type Decision } from '../../counting/testing/decision.ts';
import { dollars, type Cents } from '../../engine/money.ts';
import type { Aid } from '../aids.ts';
import type { Question } from '../count-check.ts';
import type { AnyLevel } from '../levels.ts';
import { countForBets, type Aided, type Note } from '../note.ts';
import { addNote, newReportCard, type ReportCard } from '../report-card.ts';

/**
 * What a player did, for report cards. Bets and plays are at a real table with the game's own
 * grades, so that a test never has to say what's right.
 */

// Through here, because a test that imports it itself makes the proof break all of it again.
export { heatAt } from '../../heat/heat.ts';

/** A whole deck is left, and with that the running count and the true count are the same. */
const ONE_DECK = 52;

/** A bet in smallest bets, made at this count. */
export function bet(
  level: AnyLevel,
  bets: number,
  count: number,
  {
    aided = 'no',
    cash = dollars(1_000_000),
    inShoe = ONE_DECK,
  }: { aided?: Aided; cash?: Cents; inShoe?: number } = {},
): Note {
  const { rules, smallestBet, judging, betTable } = level;
  const table = between(rules, {
    smallestBet: smallestBet / 100,
    inShoe,
    cash: [cash / 100],
  });
  const now = { running: count, marks: judging.marks };
  return {
    type: 'bet',
    grade: gradeBet(table, 0, bets * smallestBet, now, betTable),
    count: countForBets(table, count, betTable),
    canRaise: cash >= 2 * smallestBet,
    aided,
  };
}

/** What somebody does with this hand at this count. */
export function play(
  level: AnyLevel,
  what: 'hit' | 'stand',
  hand: Decision,
  count = 0,
  aided: Aided = 'no',
): Note {
  const { rules, playsBy, judging } = level;
  const now = playsBy === 'chart' ? null : { running: count, marks: judging.marks };
  const table = decision(rules, { inShoe: ONE_DECK, ...hand });
  return { type: 'play', grade: gradePlay(table, what, now), aided };
}

export function insurance(level: AnyLevel, take: boolean, count = 0, aided: Aided = 'no'): Note {
  const { rules, playsBy, judging } = level;
  const now = playsBy === 'chart' ? null : { running: count, marks: judging.marks };
  const table = decision(rules, {
    hand: '10 9',
    dealer: 'A',
    inShoe: ONE_DECK,
    insurance: true,
  });
  return { type: 'insurance', grade: gradeInsurance(table, take, now), aided };
}

export function check(
  right: boolean,
  question: Question = 'running count',
  aided: Aided = 'no',
  {
    extra = false,
    shown = [],
    rightAnswers = [4],
  }: { extra?: boolean; shown?: Aid[]; rightAnswers?: number[] } = {},
) {
  return {
    type: 'count-check',
    question,
    grade: { right, answer: right ? 4 : 5, best: 4 },
    rightAnswers,
    extra,
    shown,
    aided,
  } as const satisfies Note;
}

/** Twenty is always right to stand on, and never to hit. */
export const EASY: Decision = { hand: '10 J', dealer: '6' };
/** By the chart it's a hit, and from a true count of 0 it's a stand. */
export const SIXTEEN: Decision = { hand: '10 6', dealer: '10' };

export interface Tried {
  /** Right and wrong answers of each kind. */
  counts?: [right: number, wrong: number];
  bets?: [right: number, wrong: number];
  plays?: [right: number, wrong: number];
}

/** A report card with exactly this many right and wrong answers, for the three grades. */
export function cardWith(level: AnyLevel, { counts, bets, plays }: Tried): ReportCard {
  const card = newReportCard();
  const add = (times: number, note: Note) => {
    for (let one = 0; one < times; one++) addNote(card, level, note);
  };
  // At a bad count the smallest bet is right, and anything more is wrong.
  add(bets?.[0] ?? 0, bet(level, 1, -5));
  add(bets?.[1] ?? 0, bet(level, 8, -5));
  add(plays?.[0] ?? 0, play(level, 'stand', EASY));
  add(plays?.[1] ?? 0, play(level, 'hit', EASY));
  add(counts?.[0] ?? 0, check(true));
  add(counts?.[1] ?? 0, check(false));
  return card;
}

/** Shows this level's own skill once, so that nothing but the grades is in the way. */
export function withSkills(level: AnyLevel, card: ReportCard): ReportCard {
  for (const line of level.skillLines) card.skills[line] = { right: 1, asked: 1 };
  return card;
}
