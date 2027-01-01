import { mostToBet } from '../../src/counting/bets.ts';
import { gradeBet, gradeInsurance, gradePlay, type CountNow } from '../../src/counting/grade.ts';
import { cardsLeft } from '../../src/counting/true-count.ts';
import type { RandomSource } from '../../src/engine/shuffle.ts';
import type { Aid } from '../../src/progress/aids.ts';
import {
  answerCheck,
  newChecks,
  questionAfterHand,
  type BetweenHands,
  type Question,
} from '../../src/progress/count-check.ts';
import {
  findLevel,
  GRADES,
  LAST_NIGHT,
  type AnyLevel,
  type Level,
} from '../../src/progress/levels.ts';
import type { Shares } from '../../src/progress/montage.ts';
import { missingIn } from '../../src/progress/next-shoe.ts';
import { countForBets, type Aided } from '../../src/progress/note.ts';
import {
  addNote,
  aidsAt,
  gradesOf,
  isPassed,
  newReportCard,
  type ReportCard,
  type Tally,
} from '../../src/progress/report-card.ts';
import { PLAYER, type Watch } from './game.ts';
import { sum } from './statistics.ts';

/** Level 10 is the last night. */
export function levelNumbered(number: number): AnyLevel {
  return number === LAST_NIGHT.level ? LAST_NIGHT : findLevel(number);
}

/**
 * Asks and grades a simulated player as a level does, with the game's own count checks, grades and
 * report card. After a wrong count the player has seen the cards again, and carries on from the
 * right one. `random` picks the moments of the checks, and nothing else.
 *
 * The player never asks for an aid and never looks at one, so what this measures is their own.
 */
export function gradeAll(
  level: AnyLevel,
  random: RandomSource,
): { watch: Watch; card: ReportCard } {
  const card = newReportCard();
  const { checks: rules, judging, betTable, playsBy } = level;
  const { marks } = judging;
  const checks = rules && newChecks(rules, random);
  const forPlays = (running: number): CountNow | null =>
    playsBy === 'chart' ? null : { running, marks };
  // They only change between two hands.
  let aids = aidsAt(level, [], 0);
  const aided = (aid: Aid): Aided => (aids[aid] === 'always' ? 'always there' : 'no');

  const watch: Watch = {
    bet: ({ table, running }, bet) => {
      const grade = gradeBet(table, PLAYER, bet, { running, marks }, betTable);
      const count = countForBets(table, running, betTable);
      aids = aidsAt(level, [], card.dealt);
      addNote(card, level, {
        type: 'bet',
        grade,
        count,
        canRaise: mostToBet(table.seats[PLAYER]!) >= 2 * table.smallestBet,
        aided: aided('bet advice'),
      });
    },
    insurance: ({ table, running }, take) => {
      const grade = gradeInsurance(table, take, forPlays(running));
      addNote(card, level, { type: 'insurance', grade, aided: aided('play advice') });
    },
    play: ({ table, running }, play) => {
      const grade = gradePlay(table, play, forPlays(running));
      addNote(card, level, { type: 'play', grade, aided: aided('play advice') });
    },
    roundOver: (game) => {
      if (!rules || !checks) return;
      const { table, running, thinks, thinksTrue, thinksDecks } = game;
      const now: BetweenHands = {
        // The cards themselves are only for the replay, which nobody here looks at.
        count: { running, cardsLeft: table.shoe.length - table.next, seen: [] },
        cards: cardsLeft(table),
        shuffleDue: table.waitingFor === 'shuffle',
        judging,
      };
      const missing = 'picksShoes' in level ? missingIn(level as Level, card) : [];
      const question = questionAfterHand(checks, rules, now, random, missing);
      if (!question) return;
      const answers: Record<Question, number> = {
        'running count': thinks,
        'true count': thinksTrue,
        'decks left': thinksDecks,
      };
      const answer = answers[question];
      const { grade, again, rightAnswers } = answerCheck(checks, question, answer, now);
      addNote(card, level, {
        type: 'count-check',
        question,
        grade,
        rightAnswers,
        extra: false,
        aided: question === 'decks left' ? 'no' : aided(question),
      });
      if (again) game.thinks = running;
    },
  };
  return { watch, card };
}

export interface Results {
  /** The share of all answers that were right, on all of the cards together. */
  shares: Shares;
  /** How many of the cards pass the level, and how many would by the three grades alone. */
  passed: number;
  passedOnGrades: number;
}

export function resultsOf(level: AnyLevel, cards: readonly ReportCard[]): Results {
  const shares = Object.fromEntries(
    GRADES.map((name) => {
      const grades = cards.flatMap((card) => gradesOf(card, level)[name] ?? []);
      return [name, shareRight(grades)];
    }),
  ) as Record<(typeof GRADES)[number], number | null>;
  return {
    shares,
    passed: cards.filter((card) => isPassed(card, level)).length,
    passedOnGrades: cards.filter((card) => isPassed(card, { ...level, skillLines: [] })).length,
  };
}

/** Null when nothing was asked. */
export function shareRight(tallies: readonly Tally[]): number | null {
  const asked = sum(tallies.map((tally) => tally.asked));
  return asked === 0 ? null : sum(tallies.map(({ right }) => right)) / asked;
}
