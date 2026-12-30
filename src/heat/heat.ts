import type { Cents } from '../engine/money.ts';
import type { Table } from '../engine/table.ts';

/**
 * How suspicious the casino is of the player. It only ever hears what anybody in the room could
 * see: the bets, the chips, the hands sat out, and the shuffles. It's never told the count or a
 * card, so nothing it does can give either away. It never touches a grade.
 *
 * The numbers were settled by playing visits out: docs/research/simulation-results.md, "Heat".
 */

/** What the pit boss is doing about the player. The first is nothing at all. */
export const STAGES = ['elsewhere', 'glancing', 'closer', 'at the table', 'on the phone'] as const;
export type Stage = (typeof STAGES)[number];

/** What a player can do about it. */
export const LEVERS = ['walk away', 'sit out', 'tip', 'drink'] as const;
export type Lever = (typeof LEVERS)[number];

/**
 * What the pit boss noticed last: a bet that jumped, a long run of winning, or somebody who never
 * stays at a table for long, or who's been thrown out before.
 */
export type Reason = 'jump' | 'winning' | 'leaving' | 'known';

/** Plain data, to be saved with the table. */
export interface Heat {
  /** From 0 up. No player ever gets to see it, not even in words. */
  suspicion: number;
  reason: Reason | null;
  /** Where the pit boss was when this hand began. They only take one step in a hand. */
  began: number;
  /** Hands dealt at this table, sat out or not, and how many of those since the last shuffle. */
  hands: number;
  sinceShuffle: number;
  /** Hands to play for the ones that were sat out. */
  owes: number;
  /** Whether the player sits out the hand that's being played. */
  resting: boolean;
  /** How often each of these has happened at this table. A counter gives themself away by repeating. */
  jumps: number;
  calls: number;
  /** And how often the player has done something about it. Each time it does less. */
  tips: number;
  drinks: number;
  rests: number;
  /** How many more hands the last drink lasts. */
  drinkLasts: number;
  /** Tables left in a hurry. A longer stay makes up for half of one. */
  hurried: number;
  /** Shown the door. */
  out: boolean;
}

/** Where each stage begins. */
const FROM: Readonly<Record<Stage, number>> = {
  elsewhere: 0,
  glancing: 10,
  closer: 40,
  'at the table': 70,
  'on the phone': 90,
};
const THE_DOOR = 100;
/** Far enough into each stage that it lasts a hand or two, whatever the player does. */
const HALFWAY: Readonly<Record<Stage, number>> = {
  elsewhere: 0,
  glancing: 25,
  closer: 55,
  'at the table': 80,
  'on the phone': 94,
};

/**
 * More than twice the last bet, every doubling beyond that, and every jump before this one. No
 * step of the bet tables is more than a doubling, so going up one at a time is never a jump.
 */
const JUMP = { moreThanTwice: 12, eachDoubling: 8, eachBefore: 1 };

/** What a hand without anything to see takes off. */
const FADES = 2;
/** What a hand adds while the pit boss is on the phone. It takes them three hands to say it all. */
const PHONE_CALL = 4;
/** Where any later call begins, because they've told the first half before. It takes two hands. */
const CALLS_AGAIN = 94;

/** Winning isn't noticed before this many hands, and it takes this many smallest bets. */
const WINNING = { hands: 15, ahead: 15, adds: 5, most: 44 };

/** What a hand sat out takes off, and one that comes soon after another. Each has three to play for it. */
const SITTING_OUT = { first: 8, soonAfter: 4, owes: 3 };

const TIP = 12;
const DRINK = { atOnce: 6, eachHand: 4, lasts: 4 };
/** How much of the last one's work the next one does. */
const AGAIN = { tip: 0.6, drink: 0.6, sittingOut: 0.9 };

/** What's left of it at the next table. */
const REMEMBERED = 0.5;
/** Leaving after fewer hands than this, or right after a shuffle, from the second time on. */
const HURRIED = { hands: 10, eachTime: 15, most: 90, madeUpFor: 0.5 };

export function newHeat(): Heat {
  return {
    suspicion: 0,
    reason: null,
    began: 0,
    hands: 0,
    sinceShuffle: 0,
    owes: 0,
    resting: false,
    jumps: 0,
    calls: 0,
    tips: 0,
    drinks: 0,
    rests: 0,
    drinkLasts: 0,
    hurried: 0,
    out: false,
  };
}

/** Heat that has already got this far, to start a table with. For trying a stage out. */
export function heatAt(stage: Stage): Heat {
  return { ...newHeat(), suspicion: HALFWAY[stage], calls: stage === 'on the phone' ? 1 : 0 };
}

export function stageOf({ suspicion }: Heat): Stage {
  return STAGES[stageAt(suspicion)]!;
}

function stageAt(suspicion: number): number {
  return STAGES.findLastIndex((stage) => suspicion >= FROM[stage]);
}

/** Whether one more ordinary hand would be the last. For when the player can still do something. */
export function isNearlyOut(heat: Heat): boolean {
  const after = { ...heat };
  noticeBet(after, { bet: 1, last: 1 });
  return isLastHand(after);
}

/** Whether the player will be out once the hand that's being played is over. */
export function isLastHand(heat: Heat): boolean {
  const after = { ...heat };
  noticeHand(after, 0);
  return after.out;
}

/** How often the last bet has to be doubled to get to this one. More than once is a jump. */
export function doublings(last: Cents, bet: Cents): number {
  let times = 0;
  // A first bet has nothing before it, so it isn't up from anything.
  for (let reach = last; reach > 0 && reach < bet; reach *= 2) times += 1;
  return times;
}

export interface BetSeen {
  /** 0 for a hand that's sat out. */
  bet: Cents;
  /** The last real bet at this table, however long ago. 0 if there hasn't been one. */
  last: Cents;
}

/**
 * A hand is about to be dealt, and everybody can see what the player has bet on it. Says what the
 * pit boss noticed about it, if anything.
 */
export function noticeBet(heat: Heat, { bet, last }: BetSeen): Reason | null {
  heat.began = stageAt(heat.suspicion);
  heat.resting = bet === 0;
  if (heat.resting) {
    heat.owes += SITTING_OUT.owes;
    return null;
  }
  heat.owes = Math.max(0, heat.owes - 1);
  const times = doublings(last, bet);
  if (times < 2) return null;
  const { moreThanTwice, eachDoubling, eachBefore } = JUMP;
  raise(heat, moreThanTwice + (times - 2) * eachDoubling + heat.jumps * eachBefore, 'jump');
  heat.jumps += 1;
  return 'jump';
}

/**
 * A hand is over. `ahead` is how much the player has won at this table so far, in smallest bets,
 * and below 0 for a loss. Says what the pit boss noticed, if anything.
 */
export function noticeHand(heat: Heat, ahead: number): Reason | null {
  heat.hands += 1;
  heat.sinceShuffle += 1;
  if (heat.resting) {
    const { first, soonAfter, owes } = SITTING_OUT;
    cool(heat, (heat.owes > owes ? soonAfter : first) * AGAIN.sittingOut ** heat.rests);
    heat.rests += 1;
  }
  if (heat.drinkLasts > 0) {
    heat.drinkLasts -= 1;
    cool(heat, DRINK.eachHand * AGAIN.drink ** (heat.drinks - 1));
  }
  if (stageOf(heat) === 'on the phone') {
    // While the player sits out there's nobody to describe, so the call waits.
    if (!heat.resting) heat.suspicion += PHONE_CALL;
    heat.out = heat.suspicion >= THE_DOOR;
    return null;
  }
  cool(heat, FADES);
  const winning = heat.hands >= WINNING.hands && ahead >= WINNING.ahead;
  if (!winning || heat.suspicion >= WINNING.most) return null;
  raise(heat, Math.min(WINNING.adds, WINNING.most - heat.suspicion), 'winning');
  return 'winning';
}

/** A hand that nobody watched. The player was there and played it, and that's all there is to it. */
export function missHand(heat: Heat): void {
  heat.owes = Math.max(0, heat.owes - 1);
  heat.hands += 1;
  heat.sinceShuffle += 1;
}

/** The dealer has shuffled because the cut card was out, and not because of the player. */
export function noticeShuffle(heat: Heat): void {
  heat.sinceShuffle = 0;
}

/**
 * Whether the player may sit out another hand. Two in a row is fine, and after that the dealer wants
 * to see three bets for each. Without a limit, skipping every bad count would be the best way to
 * play.
 */
export function mayRest({ owes }: Heat): boolean {
  return owes <= SITTING_OUT.owes;
}

/** One step closer in a hand is the most, so that every stage can be seen before the next. */
function raise(heat: Heat, by: number, reason: Reason): void {
  heat.reason = reason;
  const before = stageOf(heat);
  const next = STAGES[heat.began + 1];
  const after = STAGES[heat.began + 2];
  let most = Infinity;
  // A call starts at its beginning, so that there's always time to do something about it.
  if (next === 'on the phone') most = heat.calls === 0 ? FROM[next] : CALLS_AGAIN;
  else if (after) most = FROM[after] - 1;
  heat.suspicion = Math.min(heat.suspicion + by, Math.max(most, heat.suspicion));
  if (before !== 'on the phone' && stageOf(heat) === 'on the phone') heat.calls += 1;
}

function cool(heat: Heat, by: number): void {
  heat.suspicion = Math.max(0, heat.suspicion - by);
}

/** What the dealer gets for a tip. */
export function tipCosts(smallestBet: Cents): Cents {
  return smallestBet;
}

/** The dealer puts in a word for the player. The chips are the caller's to move. */
export function tip(heat: Heat): void {
  cool(heat, TIP * AGAIN.tip ** heat.tips);
  heat.tips += 1;
}

/** Card counters don't drink. Tourists do, and then somebody talks to them. */
export function drink(heat: Heat): void {
  cool(heat, DRINK.atOnce * AGAIN.drink ** heat.drinks);
  heat.drinks += 1;
  heat.drinkLasts = DRINK.lasts;
}

/**
 * Whether the dealer has been told to shuffle before the next hand, although the cut card isn't out
 * yet. With the pit boss at the table, only half as many cards are dealt as usual. Ask after every
 * hand.
 */
export function shufflesEarly(heat: Heat, table: Table): boolean {
  if (stageAt(heat.suspicion) < STAGES.indexOf('at the table')) return false;
  const usual = table.shoe.length * table.rules.dealtBeforeShuffle;
  return !table.shuffleDue && table.next >= usual / 2;
}

/**
 * Whether this would keep the player in for one more hand, if they bet nothing special on it.
 * Everything wears off with use, and it's no good to be told to do something that won't help.
 */
export function wouldHelp(heat: Heat, lever: Lever): boolean {
  // While the player sits out, the call waits.
  if (lever === 'walk away' || lever === 'sit out') return true;
  const after = { ...heat };
  if (lever === 'tip') tip(after);
  else drink(after);
  return !isNearlyOut(after);
}

/** How a player leaves a table in a hurry, or null if they don't. Everybody may do it once. */
export function hurry({ hands, sinceShuffle }: Heat): 'after a shuffle' | 'soon' | null {
  // Somebody who hasn't played a hand hasn't really been there.
  if (hands === 0) return null;
  if (sinceShuffle === 0) return 'after a shuffle';
  return hands < HURRIED.hands ? 'soon' : null;
}

/**
 * The player gets up from this table, and this is what the next one starts with. Pit bosses talk to
 * each other, so some of it comes along, and somebody who never stays for long is talked about
 * most. The same goes for a player who's been thrown out: next time they're remembered. But that
 * wasn't their idea, so it doesn't count as leaving in a hurry, and half of those are settled by it.
 * Otherwise somebody who has left a few tables early would be thrown out of every one after that.
 */
export function leaveTable(heat: Heat): Heat {
  // Sitting down and getting up again changes nothing.
  if (heat.hands === 0) return { ...heat };
  const next = newHeat();
  next.suspicion = Math.floor(heat.suspicion * REMEMBERED);
  if (heat.out) next.hurried = Math.floor(heat.hurried / 2);
  else if (hurry(heat)) next.hurried = heat.hurried + 1;
  else next.hurried = Math.max(0, heat.hurried - HURRIED.madeUpFor);
  if (next.hurried > 1) {
    const more = (next.hurried - 1) * HURRIED.eachTime;
    next.suspicion = Math.min(HURRIED.most, next.suspicion + more);
    next.reason = 'leaving';
  }
  if (heat.out) next.reason = 'known';
  return next;
}
