import type { BetGrade } from '../counting/grade.ts';
import { AIDS, type Aid, type Aids } from './aids.ts';
import type { PlaysBy } from './advice.ts';
import { partOfShoe } from './count-check.ts';
import {
  GRADES,
  SKILL_LINES,
  type AnyLevel,
  type GradeName,
  type Level,
  type SkillLine,
} from './levels.ts';
import type { Note } from './note.ts';

export interface Tally {
  right: number;
  asked: number;
}

/** What a level goes by when it's over. Plain data, to be saved with the table. */
export interface ReportCard {
  /** Hands the player has bet on. One that's sat out isn't part of the level. */
  hands: number;
  /** Every kind of question by itself. The grades put them together. */
  runningCounts: Tally;
  trueCounts: Tally;
  decksLeft: Tally;
  bets: Tally;
  plays: Tally;
  insurance: Tally;
  /** How often an aid was asked for, by the grade it costs. */
  requests: Record<GradeName, number>;
  skills: Record<SkillLine, Tally>;
  /** What was bet at each count, for the chance of going broke. In smallest bets. */
  staked: { count: number; bet: number }[];
  /** Everything that was wrong, with the hand it happened in. The first hand is 1. */
  wrong: { hand: number; note: Graded }[];
}

type Graded = Extract<Note, { grade: unknown }>;

export function newReportCard(): ReportCard {
  const none = (): Tally => ({ right: 0, asked: 0 });
  return {
    hands: 0,
    runningCounts: none(),
    trueCounts: none(),
    decksLeft: none(),
    bets: none(),
    plays: none(),
    insurance: none(),
    requests: { counts: 0, bets: 0, plays: 0 },
    skills: Object.fromEntries(SKILL_LINES.map((line) => [line, none()])) as ReportCard['skills'],
    staked: [],
    wrong: [],
  };
}

const TALLIES = {
  'running count': 'runningCounts',
  'true count': 'trueCounts',
  'decks left': 'decksLeft',
} as const;

/** What an aid helps with, and so what it costs to ask for it. */
const GRADE_OF: Readonly<Record<Aid, GradeName>> = {
  'card values': 'counts',
  'running count': 'counts',
  'true count': 'counts',
  'bet advice': 'bets',
  'play advice': 'plays',
};

const NONE: Tally = { right: 0, asked: 0 };

/** What comes back when one of these isn't good enough. */
const AID_FOR: Readonly<Record<GradeName | SkillLine, Aid>> = {
  counts: 'running count',
  bets: 'bet advice',
  plays: 'play advice',
  'true counts': 'true count',
  'raised bets': 'bet advice',
  // There's no aid for this one by itself. It's what the true count is divided by.
  'decks left early': 'true count',
  'decks left late': 'true count',
  'count-based plays': 'play advice',
  'other count-based plays': 'play advice',
};

/** What would answer a count check, if it were on the table. */
const AID_FOR_QUESTION = {
  'running count': 'running count',
  'true count': 'true count',
  'decks left': null,
} as const;

/** Writes down one more thing the player did. */
export function addNote(card: ReportCard, level: AnyLevel, note: Note): void {
  switch (note.type) {
    case 'bought-in':
      return;
    case 'aid-asked-for':
      card.requests[GRADE_OF[note.aid]] += 1;
      return;
    case 'bet':
      card.hands += 1;
      card.staked.push({ count: note.count, bet: note.grade.answer / level.smallestBet });
      // Before betting is taught, a bet is nobody's business. And with less than two bets left, the
      // smallest is right at every count, so it says nothing.
      if (level.passMarks.bets === null || !note.canRaise) return;
      add(card.bets, note.grade.right);
      break;
    case 'insurance':
      add(card.insurance, note.grade.right);
      break;
    case 'play':
      add(card.plays, note.grade.right);
      break;
    case 'count-check': {
      const aid = AID_FOR_QUESTION[note.question];
      // While the answer is on the table for a while, only the hands that are played bring a check.
      // Otherwise somebody could go from table to table, and collect as many as they like.
      if (note.extra && aid && isHereForAWhile(note, level, aid)) return;
      add(card[TALLIES[note.question]], note.grade.right);
      break;
    }
  }
  if (!note.grade.right) card.wrong.push({ hand: card.hands, note });

  for (const skill of skillsIn(note)) {
    // The right answer says nothing yet.
    if (isHereForAWhile(note, level, AID_FOR[skill])) continue;
    // What somebody asked for isn't theirs, but the question has been put to them.
    add(card.skills[skill], note.grade.right && note.aided !== 'asked for');
  }
}

/** Whether the aid was there without asking, but goes away later in the level. */
function isHereForAWhile({ aided }: Graded, level: AnyLevel, aid: Aid): boolean {
  return aided === 'always there' && level.aids[aid] !== 'always';
}

function add(tally: Tally, right: boolean): void {
  tally.asked += 1;
  if (right) tally.right += 1;
}

const BOTH: SkillLine[] = ['count-based plays', 'other count-based plays'];

/** The skills it takes to get this right. None for anything that can be right without one. */
function skillsIn(note: Graded): SkillLine[] {
  switch (note.type) {
    case 'count-check': {
      if (note.question === 'true count') return ['true counts'];
      const part = note.question === 'decks left' ? partOfShoe(note.rightAnswers) : null;
      return part ? [`decks left ${part}`] : [];
    }
    case 'bet':
      return onlyARaise(note.grade) ? ['raised bets'] : [];
    case 'play': {
      const { countPlay, rightPlays } = note.grade;
      if (!countPlay) return [];
      const is16 = countPlay.total === 16;
      // The chart hits every hand that has a count-based play.
      if (!rightPlays.includes('hit')) return is16 ? ['count-based plays'] : BOTH;
      return is16 && !rightPlays.includes('stand') ? ['other count-based plays'] : [];
    }
    case 'insurance': {
      const { best, eitherIsRight } = note.grade;
      return best && !eitherIsRight ? BOTH : [];
    }
  }
}

function onlyARaise({ smallestIsRight, rightFrom }: BetGrade): boolean {
  return !smallestIsRight && rightFrom !== null;
}

/** One of the three grades. */
export interface GradeOnCard extends Tally {
  /** How many of those that were asked are help that was asked for. */
  requests: number;
  /** From 0 to 1. Where nothing was asked, nothing was wrong. */
  share: number;
  passed: boolean;
}

/**
 * The three grades, or null where the level doesn't have one. Asking for an aid costs as much as a
 * wrong answer. An insurance answer is a play like any other.
 */
export function gradesOf(
  card: ReportCard,
  { passMarks, wrongCountsLetThrough }: AnyLevel,
): Record<GradeName, GradeOnCard | null> {
  const grade = (name: GradeName, tallies: Tally[], letThrough = 0): GradeOnCard | null => {
    const mark = passMarks[name];
    if (mark === null) return null;
    const requests = card.requests[name];
    const right = tallies.reduce((sum, tally) => sum + tally.right, 0);
    const asked = tallies.reduce((sum, tally) => sum + tally.asked, requests);
    const share = asked === 0 ? 1 : right / asked;
    return { right, asked, requests, share, passed: share >= mark || asked - right <= letThrough };
  };
  const { runningCounts, trueCounts, decksLeft, bets, plays, insurance } = card;
  return {
    counts: grade('counts', [runningCounts, trueCounts, decksLeft], wrongCountsLetThrough),
    bets: grade('bets', [bets]),
    plays: grade('plays', [plays, insurance]),
  };
}

/** The level's own skill: at least one, and at least half of them. */
export function isShown({ right, asked }: Tally): boolean {
  return asked > 0 && right >= asked / 2;
}

/** The grades and skill lines that aren't good enough. None at all is a pass. */
export function failedOn(card: ReportCard, level: AnyLevel): (GradeName | SkillLine)[] {
  const grades = gradesOf(card, level);
  return [
    ...GRADES.filter((name) => grades[name]?.passed === false),
    ...level.skillLines.filter((line) => !isShown(card.skills[line])),
  ];
}

export function isPassed(card: ReportCard, level: AnyLevel): boolean {
  return failedOn(card, level).length === 0;
}

/**
 * Whether enough has been graded for the level to end at the next shuffle. It goes on until the
 * player has had a chance to show the level's own skill, so that nobody passes or fails for want of
 * one.
 */
export function isLongEnough(card: ReportCard, level: Level): boolean {
  const { length, passMarks, skillLines } = level;
  const checks = card.runningCounts.asked + card.trueCounts.asked + card.decksLeft.asked;
  return (
    card.hands >= length.hands &&
    (passMarks.counts === null || checks >= length.checks) &&
    (passMarks.bets === null || card.bets.asked >= length.bets) &&
    card.plays.asked + card.insurance.asked >= length.plays &&
    skillLines.every((line) => card.skills[line].asked > 0)
  );
}

/**
 * The aids that are tied to what wasn't good enough. For the count that's the running count, unless
 * the player had enough of those right. Then it's what they did with it that went wrong.
 */
export function aidsToBringBack(card: ReportCard, level: AnyLevel): Aid[] {
  const running = { ...card, trueCounts: NONE, decksLeft: NONE };
  const canCount = gradesOf(running, level).counts?.passed;
  const wanted = failedOn(card, level).map((name) =>
    name === 'counts' && canCount ? 'true count' : AID_FOR[name],
  );
  return AIDS.filter((aid) => wanted.includes(aid));
}

/** An aid that isn't there for the whole level is there for this many hands. */
export const HELPED_HANDS = 20;

/** The aids at this moment of a level, after this many hands. */
export function aidsAt(level: AnyLevel, broughtBack: readonly Aid[], hands: number): Aids {
  const setting = (aid: Aid) => {
    const usual = level.aids[aid];
    if (usual === 'always') return usual;
    if (usual !== 'always, then on request' && !broughtBack.includes(aid)) return usual;
    return hands < HELPED_HANDS ? 'always' : 'on request';
  };
  return Object.fromEntries(AIDS.map((aid) => [aid, setting(aid)])) as Aids;
}

/** Play advice that has come back helps with every hand, and not only with the ones that are new. */
export function playsByAt({ playsBy }: AnyLevel, broughtBack: readonly Aid[]): PlaysBy {
  const back = broughtBack.includes('play advice');
  return back && playsBy === 'count-based plays' ? 'chart and count' : playsBy;
}
