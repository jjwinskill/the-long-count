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
import { asksToDivide } from './count-check.ts';
import type { Level, SkillLine } from './levels.ts';
import { LONGEST_WAIT, skillsIn, type ReportCard } from './report-card.ts';
import type { Graded } from './report-card.ts';

/**
 * What a level teaches can take a long time to come up by chance. One of the five count-based plays
 * is right about once in 35 hands, and one try in ten at level 8 went on for 110 hands, which is
 * three quarters of an hour, just to be asked once.
 *
 * So when a level is nearly long enough and something on its list hasn't come up yet, the dealer
 * gets a shoe in which it does. It's a shoe like any other, shuffled until one fits. The player is
 * told beforehand. Nobody passes by it who wouldn't have: whoever hasn't got the skill is only asked
 * sooner.
 */

/** About as many as there are in a shoe of two decks with five people at the table, dealer and all. */
const HANDS_IN_A_SHOE = 6;

/** Nearly always it's one of the first ten. After so many, the best there has been will do. */
const MOST_SHUFFLES = 200;

/** The next shoe: an ordinary one, or one in which whatever hasn't come up yet does. */
export function nextShoe(
  cards: readonly Card[],
  random: RandomSource,
  level: Level,
  card: ReportCard,
): readonly Card[] {
  const wanted = cards.length === level.rules.decks * 52 ? wantedIn(level, card) : [];
  let best = shuffle(cards, random);
  if (wanted.length === 0) return best;
  let most = 0;
  for (let shuffles = 1; ; shuffles++) {
    const shoe = shuffles === 1 ? best : shuffle(cards, random);
    const comes = comingUpIn(shoe, level);
    const many = wanted.filter((line) => comes.has(line)).length;
    if (many > most) [best, most] = [shoe, many];
    if (most === wanted.length || shuffles === MOST_SHUFFLES) return best;
  }
}

/** What the level still has to ask, when there's about one shoe to go. */
export function wantedIn(level: Level, { hands, skills }: ReportCard): SkillLine[] {
  if (!level.picksShoes || hands + HANDS_IN_A_SHOE < level.length.hands) return [];
  return hands >= LONGEST_WAIT ? [] : level.skillLines.filter((line) => skills[line].asked === 0);
}

/** The seats that are taken, in the order they fill, with the player's first. */
const SEATS = [2, 1, 3, 0, 4];
const PLAYER = 2;
/** So much that nobody ever runs out of it. */
const PLENTY = 10_000;

/**
 * Everything that only the level's own skill gets right in this shoe, for somebody who makes no
 * mistake. Whoever plays a hand another way gets other cards after it, so for them it may not come.
 */
export function comingUpIn(shoe: readonly Card[], level: Level): Set<SkillLine> {
  const { rules, smallestBet, others, judging, betTable, playsBy, checks } = level;
  const comes = new Set<SkillLine>();
  const note = (graded: Graded) => skillsIn(graded).forEach((line) => comes.add(line));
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
    if (checks?.trueCount === 'every chance' && asksToDivide(after)) comes.add('true counts');
  }
  return comes;
}

/** The dealer would shuffle now: after the last hand, or in the middle of one that took every card. */
const isOver = ({ waitingFor }: Table) => waitingFor === 'shuffle';

/** The running count of everything that's been dealt where the player can see it. */
function runningAt({ shoe, next, dealer }: Table): number {
  // The first card was burned, and nobody saw it.
  const dealt = shoe.slice(1, next).reduce((sum, { rank }) => sum + hiLoValue(rank), 0);
  return dealer.faceDown ? dealt - hiLoValue(dealer.faceDown.rank) : dealt;
}
