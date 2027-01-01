import { bestBet } from '../counting/bets.ts';
import { newCount } from '../counting/count.ts';
import { gradeBet, gradeInsurance, gradePlay } from '../counting/grade.ts';
import { hiLoValue } from '../counting/hi-lo.ts';
import { bestPlay, shouldInsure } from '../counting/strategy.ts';
import { cardsLeft, trueCount } from '../counting/true-count.ts';
import { act } from '../engine/act.ts';
import { shuffle, type RandomSource } from '../engine/shuffle.ts';
import { openTable, type Table } from '../engine/table.ts';
import type { Card } from '../engine/card.ts';
import { countForPlays } from './advice.ts';
import { canAsk } from './count-check.ts';
import type { Level, SkillLine } from './levels.ts';
import { LONGEST_WAIT, skillsIn, type Graded, type ReportCard } from './report-card.ts';

/**
 * What a level teaches can take a long time to come up by chance. One of the five count-based plays
 * is right about once in 35 hands, and one try in ten at level 8 went on for 110 hands, which is
 * three quarters of an hour, just to be asked once.
 *
 * So when something on a level's list hasn't come up yet, the dealer gets a shoe in which it does.
 * It's a shoe like any other, shuffled until one fits. Two things keep that from giving anything
 * away, because otherwise somebody could play by the chart and then stand on everything in that one:
 *
 * - **Nobody knows which shoe it is.** It's any of those that are left, by chance.
 * - **A shoe with a count-based play in it also has hands where that would be wrong.** So whoever
 *   always stands, or always insures, gets those wrong.
 */

/** A few less than there are in a shoe of two decks with five people at the table, dealer and all. */
const HANDS_IN_A_SHOE = 5;

/** Mostly it's one of the first few hundred. After so many, the best there has been will do. */
const MOST_SHUFFLES = 1_000;

/** This many hands where a count-based play would be wrong. One slip is forgiven, and two aren't. */
const TRAPS = 2;

/** The next shoe: an ordinary one, or one in which whatever hasn't come up yet does. */
export function nextShoe(
  cards: readonly Card[],
  random: RandomSource,
  level: Level,
  card: ReportCard,
): readonly Card[] {
  const missing = cards.length === level.rules.decks * 52 ? missingIn(level, card) : [];
  const shoesLeft = Math.max(1, Math.ceil((level.length.hands - card.hands) / HANDS_IN_A_SHOE));
  const isPicked = missing.length > 0 && random() < 1 / shoesLeft;
  let best = shuffle(cards, random);
  if (!isPicked) return best;
  const needsTraps = missing.some((line) => BY_THE_COUNT.includes(line));
  // What's missing comes first. A shoe with only the traps in it would be no use to anybody.
  const enough = 2 * missing.length + (needsTraps ? 1 : 0);
  let most = 0;
  for (let shuffles = 1; ; shuffles++) {
    const shoe = shuffles === 1 ? best : shuffle(cards, random);
    const { lines, traps } = comingUpIn(shoe, level);
    const many = missing.filter((line) => lines.has(line)).length;
    const fits = 2 * many + (needsTraps && traps >= TRAPS ? 1 : 0);
    if (fits > most) [best, most] = [shoe, fits];
    if (most === enough || shuffles === MOST_SHUFFLES) return best;
  }
}

const BY_THE_COUNT: readonly SkillLine[] = ['count-based plays', 'other count-based plays'];

/**
 * What the level still has to ask. Not in the first hands, where the help with it may still be there,
 * so that it wouldn't count.
 */
export function missingIn(level: Level, { hands, skills }: ReportCard): SkillLine[] {
  if (!level.picksShoes || hands < level.helpedHands || hands >= LONGEST_WAIT) return [];
  return level.skillLines.filter((line) => skills[line].asked === 0);
}

/** The seats that are taken, in the order they fill, with the player's first. */
const SEATS = [2, 1, 3, 0, 4];
const PLAYER = 2;
/** So much that nobody ever runs out of it. */
const PLENTY = 10_000;

/**
 * Everything that only the level's own skill gets right in this shoe, for somebody who makes no
 * mistake, and how many hands there are where one of the count-based plays would be wrong. Whoever
 * plays a hand another way gets other cards after it, so for them it may not come.
 */
export function comingUpIn(
  shoe: readonly Card[],
  level: Level,
): { lines: Set<SkillLine>; traps: number } {
  const { rules, smallestBet, others, judging, betTable, playsBy, checks } = level;
  const comes = new Set<SkillLine>();
  let traps = 0;
  const note = (graded: Graded) => {
    skillsIn(graded).forEach((line) => comes.add(line));
    if (isTrap(graded)) traps += 1;
  };
  const taken = SEATS.slice(0, others + 1);
  const table = openTable(rules, smallestBet);
  act(table, { type: 'shuffle', shoe });
  for (const seat of taken) act(table, { type: 'sit', seat, cash: PLENTY * smallestBet });
  while (!isOver(table)) {
    const running = runningAt(table);
    const bet = bestBet(table, PLAYER, running, betTable);
    const now = { running, marks: judging.marks };
    const grade = gradeBet(table, PLAYER, bet, now, betTable);
    note({ type: 'bet', grade, count: running, canRaise: true, aided: 'no' });
    for (const seat of taken) {
      act(table, { type: 'bet', seat, bet: seat === PLAYER ? bet : smallestBet });
    }
    act(table, { type: 'deal' });
    while (table.turn && table.waitingFor !== 'shuffle') {
      const { seat } = table.turn;
      const isPlayer = seat === PLAYER;
      const count = countForPlays(playsBy, runningAt(table), judging);
      const thinks = isPlayer && count ? trueCount(count.running, cardsLeft(table).inShoe) : null;
      if (table.waitingFor === 'insurance') {
        const take = isPlayer && shouldInsure(table, thinks);
        const graded = isPlayer && gradeInsurance(table, take, count);
        if (graded) note({ type: 'insurance', grade: graded, aided: 'no' });
        act(table, { type: 'insure', seat, take });
      } else {
        const play = bestPlay(table, thinks);
        if (isPlayer) note({ type: 'play', grade: gradePlay(table, play, count), aided: 'no' });
        act(table, { type: play, seat });
      }
    }
    const after = {
      count: { ...newCount(), running: runningAt(table) },
      cards: cardsLeft(table),
      shuffleDue: table.shuffleDue,
      judging,
    };
    // Whatever is missing is asked for as soon as it can be: see `questionAfterHand`.
    if (checks) canAsk(checks, after).forEach((line) => comes.add(line));
  }
  return { lines: new Set(level.skillLines.filter((line) => comes.has(line))), traps };
}

/** Whether it's one of the five, at a count where the chart is right about it. */
function isTrap(note: Graded): boolean {
  if (note.type === 'insurance') return !note.grade.best && !note.grade.eitherIsRight;
  return note.type === 'play' && !!note.grade.countPlay && !note.grade.rightPlays.includes('stand');
}

/** The dealer would shuffle now: after the last hand, or in the middle of one that took every card. */
const isOver = ({ waitingFor }: Table) => waitingFor === 'shuffle';

/** The running count of everything that's been dealt where the player can see it. */
function runningAt({ shoe, next, dealer }: Table): number {
  // The first card was burned, and nobody saw it.
  const dealt = shoe.slice(1, next).reduce((sum, { rank }) => sum + hiLoValue(rank), 0);
  return dealer.faceDown ? dealt - hiLoValue(dealer.faceDown.rank) : dealt;
}
