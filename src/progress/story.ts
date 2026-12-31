import { dollars, type Cents } from '../engine/money.ts';
import type { Heat } from '../heat/heat.ts';
import { AIDS, type Aid } from './aids.ts';
import { findLevel, FINISHED_LEVEL, LAST_NIGHT, LEVELS, type Level } from './levels.ts';
import { cashAfterMontage, type Shares } from './montage.ts';
import type { Note } from './note.ts';
import { newStreak, noteCount, type Streak } from './streak.ts';
import {
  addNote,
  aidsToBringBack,
  gradesOf,
  isLongEnough,
  isPassed,
  newReportCard,
  type ReportCard,
  walkOut,
} from './report-card.ts';

/** What the player sees next. Everything at a level comes in this order. */
export type Step = 'lesson' | 'table' | 'report card' | 'montage' | 'the end for now';

/**
 * One game, from the kitchen table to Calloway's. It's plain data, and only the functions in this
 * file change it. `Seat` is the table the player sits at, as the table itself wants it saved.
 *
 * Every dollar the player has came from one of four places: what they began with, the cards, a
 * montage, or Earl. What comes from Earl is owed, so that no loss is ever undone by starting again.
 */
export interface Story<Seat = unknown> {
  /** What the player typed. It never leaves the browser. */
  name: string;
  /** Where it began: level 1, unless somebody is only trying out a later one. */
  from: number;
  level: number;
  step: Step;
  /**
   * How far the player is in what this step shows: which part of it, and where in that part. At the
   * table, where they are in the scene for going broke.
   */
  at: { part: number; bookmark: unknown };
  /** Lessons before this level that the player has shown they can do without, by name. */
  known: string[];
  /** The player's money. While they sit at a table it's there, and this is what they brought. */
  cash: Cents;
  /** The same for matchsticks, which aren't money. */
  matchsticks: Cents;
  /** What Earl is owed, all in all. */
  owes: Cents;
  /** Aids that came back because this level was failed. They stay until it's passed. */
  broughtBack: Aid[];
  /** How often this level has been tried before. */
  triesBefore: number;
  card: ReportCard;
  /** Right counts in a row in this try, and how much faster the dealer goes for them. */
  streak: Streak;
  /** What the player had when this try began, and what they've been lent in the middle of it. */
  startedWith: Cents;
  lent: Cents;
  /** What the last montage paid. */
  paid: Cents;
  /** Null before the player has sat down. */
  seat: Seat | null;
  /** What this table gets from the last one: hands until the next count check, and suspicion. */
  handsToGo: number | null;
  heat: Heat | null;
  /**
   * From before there were settings for the whole game. `settings.ts` has them now, and this is only
   * looked at once, for somebody who had switched the pit boss off by then.
   */
  settings: { heat: boolean };
  /** Settles everything that's left to chance, together with how many tables there have been. */
  seed: number;
  tables: number;
}

/** What the player has of their own at the beginning. It stays in their pocket until level 3. */
export const OWN_CASH = dollars(200);
/** What everyone starts with at a table that's played for matchsticks. */
export const MATCHSTICKS = dollars(200);

/** A game from the beginning, or from any level, for trying it out. */
export function newStory<Seat>(
  { name, seed }: { name: string; seed: number },
  level = 1,
): Story<Seat> {
  return {
    name,
    from: level,
    level,
    step: 'lesson',
    at: { part: 0, bookmark: null },
    known: [],
    cash: Math.max(OWN_CASH, findLevel(level).minimumCash),
    matchsticks: MATCHSTICKS,
    owes: 0,
    broughtBack: [],
    triesBefore: 0,
    card: newReportCard(),
    streak: newStreak(),
    startedWith: 0,
    lent: 0,
    paid: 0,
    seat: null,
    handsToGo: null,
    heat: null,
    settings: { heat: true },
    seed,
    tables: 0,
  };
}

/** The first level after Hot Springs. */
export const FIRST_IN_RENO = LEVELS.find(({ place }) => place === 'reno')!.level;

/**
 * A game that begins in Reno, for somebody who has shown that they can do what Hot Springs asks. They
 * have what everybody begins with, and nothing was played, so nothing was won. What the table takes
 * beyond that is a loan from Earl, by the same rule as when a level is started again.
 */
export function storyFromReno<Seat>(who: { name: string; seed: number }): Story<Seat> {
  return { ...newStory<Seat>(who), level: FIRST_IN_RENO };
}

/** The level that the player is at. After the last one there is that's still the one. */
export function levelOf({ level }: Pick<Story, 'level'>): Level {
  return findLevel(Math.min(level, LEVELS.length));
}

/**
 * Whether the player has done everything there is, in a story that's finished up to this level. What
 * the last level paid is part of that level, so it comes first. Nothing about the game changes while
 * it waits: it's at the beginning of the next level.
 */
export function isWaiting(
  { level, step }: Pick<Story, 'level' | 'step'>,
  finished = FINISHED_LEVEL,
): boolean {
  const isPaid = step !== 'montage' || level > finished + 1;
  return level > finished && isPaid;
}

/** What the player has to play with at this level: money, or matchsticks. */
export function purseOf(story: Story): Cents {
  return levelOf(story).money === 'matchsticks' ? story.matchsticks : story.cash;
}

/** What Earl has to add before the player may sit down at this level. */
export function shortOf(story: Story): Cents {
  return Math.max(0, levelOf(story).minimumCash - story.cash);
}

/** Begins a new try at the level. Whoever hasn't got the minimum cash borrows what's missing. */
export function sitDown(story: Story): void {
  const short = shortOf(story);
  story.cash += short;
  story.owes += short;
  story.matchsticks = MATCHSTICKS;
  story.card = newReportCard();
  story.streak = newStreak();
  story.startedWith = purseOf(story);
  story.lent = 0;
  story.handsToGo = null;
  story.seat = null;
  story.step = 'table';
}

/** In smallest bets: five of the biggest in the bet table. */
const STAKE = 40;

/**
 * What a player gets who hasn't got the smallest bet any more. It's a loan from Earl. In the
 * kitchen it's matchsticks, and he doesn't count those.
 */
export function stakeAt({ money, smallestBet }: Level): Cents {
  return money === 'matchsticks' ? MATCHSTICKS : STAKE * smallestBet;
}

/** Writes down what the player did at the table. */
export function note(story: Story, what: Note): void {
  const level = levelOf(story);
  if (what.type === 'bought-in') {
    // Whatever was said about it has been said. The next time begins at its beginning.
    story.at = { part: 0, bookmark: null };
    story.lent += what.cash;
    if (level.money === 'dollars') story.owes += what.cash;
  }
  if (what.type === 'count-check') noteCount(story.streak, level, what);
  addNote(story.card, level, what);
}

/** What somebody takes along when they get up from a table. */
export interface Left {
  cash: Cents;
  /** What the next pit boss has heard. */
  heat: Heat | null;
  handsToGo: number | null;
  /** Whether they left in the middle of a shoe. */
  midShoe: boolean;
}

/**
 * The player got up from the table: the level is over, or they walked away, or they were thrown
 * out. The grades so far stay. If enough has been graded that's the end of the level, however they
 * left, and if not it goes on at another table.
 */
export function getUp(story: Story, left: Left): void {
  leaveSeat(story, left);
  if (left.midShoe) walkOut(story.card);
  if (isLongEnough(story.card, levelOf(story))) story.step = 'report card';
}

function leaveSeat(story: Story, { cash, heat, handsToGo }: Left): void {
  if (levelOf(story).money === 'matchsticks') story.matchsticks = cash;
  else story.cash = cash;
  story.heat = heat;
  story.handsToGo = handsToGo;
  story.seat = null;
  story.tables += 1;
}

/** Gives up this try and goes back to before the level, with whatever is left and nothing more. */
export function startLevelOver(story: Story, left: Left): void {
  leaveSeat(story, left);
  tryAgain(story);
}

function tryAgain(story: Story): void {
  // Whoever has failed may need every one of them after all.
  story.known = [];
  story.triesBefore += 1;
  goTo(story, 'lesson');
}

function goTo(story: Story, step: Step): void {
  story.at = { part: 0, bookmark: null };
  story.step = step;
}

/** What this try has won or lost at the tables, tips included and loans left out. */
export function wonAt(story: Story): Cents {
  return purseOf(story) - story.startedWith - story.lent;
}

/** The report card as the montage wants it. */
export function sharesOf(card: ReportCard, level: Level): Shares {
  const { counts, bets, plays } = gradesOf(card, level);
  return {
    counts: counts && counts.share,
    bets: bets && bets.share,
    plays: plays && plays.share,
  };
}

/** What a passed level is worth to this player, with what makes up a shortfall. */
export function montageFor(story: Story): Cents {
  const level = levelOf(story);
  return cashAfterMontage(level, sharesOf(story.card, level), story.cash) - story.cash;
}

/** The player has seen this step, and wants the next one. The table ends in ways of its own. */
export function goOn(story: Story): void {
  switch (story.step) {
    case 'report card':
      if (isPassed(story.card, levelOf(story))) pass(story);
      else fail(story);
      break;
    case 'montage':
      goTo(story, story.level === LAST_NIGHT.level ? 'the end for now' : 'lesson');
      break;
    case 'lesson':
      sitDown(story);
      break;
    case 'table':
    case 'the end for now':
      break;
  }
}

function pass(story: Story): void {
  const before = levelOf(story);
  story.paid = montageFor(story);
  story.cash += story.paid;
  moveUp(story);
  goTo(story, before.money === 'matchsticks' ? 'lesson' : 'montage');
}

/**
 * The player has shown beforehand that they know what this level teaches. They go on as if they had
 * passed it, but nothing was played, so nothing is paid. Only before they've sat down.
 */
export function skipLevel(story: Story): void {
  if (story.step !== 'lesson') return;
  moveUp(story);
  goTo(story, 'lesson');
}

function moveUp(story: Story): void {
  const { rules } = levelOf(story);
  story.level += 1;
  story.known = [];
  story.triesBefore = 0;
  story.broughtBack = [];
  // Another town has another pit boss, who hasn't heard of anybody yet.
  if (levelOf(story).rules !== rules) story.heat = null;
}

function fail(story: Story): void {
  const back = aidsToBringBack(story.card, levelOf(story));
  story.broughtBack = AIDS.filter((aid) => back.includes(aid) || story.broughtBack.includes(aid));
  tryAgain(story);
}
