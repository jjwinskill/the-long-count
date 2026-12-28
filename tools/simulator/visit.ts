import { act } from '../../src/engine/act.ts';
import {
  doublings,
  drink,
  leaveTable,
  mayRest,
  newHeat,
  noticeBet,
  noticeHand,
  noticeShuffle,
  shufflesEarly,
  STAGES,
  stageOf,
  tip,
  tipCosts,
} from '../../src/heat/heat.ts';
import { ENDLESS, PLAYER, SimulatedGame, type Setting } from './game.ts';
import type { Cents } from '../../src/engine/money.ts';
import type { Skill } from './player.ts';

/** How a player bets, seen from the pit. */
export type Bets =
  /** What the bet table says, so the bet jumps when the count does. */
  | 'to the letter'
  /** The same, but never up by more than one step of the table at once. */
  | 'one step at a time'
  /** The smallest bet and eight times that, in turn, whatever the count. */
  | 'smallest, then eight times'
  /** Eight times the smallest at a good count, and no bet at any other, or the smallest if there has to be one. */
  | 'only at good counts'
  /** 1, 3, 7, 15: as far as it goes without skipping a step of the bet table. */
  | 'nearly two steps at a time'
  | 'always the smallest';

/** What a player does about the pit boss. */
export type Levers =
  | 'none'
  /** Sits out, orders a drink or tips, going by what the pit boss does. */
  | 'some'
  /** Everything there is, all the time, except walking away. */
  | 'everything'
  /** Nothing until the pit boss picks up the phone, and then leaves. */
  | 'walks'
  /** Leaves every table as soon as the count is below 0, and sits down at another one. */
  | 'leaves bad shoes'
  /** Sits out every hand at a bad count that the dealer lets them. */
  | 'skips bad hands';

export interface VisitOptions {
  setting: Setting;
  skill: Skill;
  bets: Bets;
  levers: Levers;
  /** Without it nobody is watching, and nobody shuffles early. */
  heat: boolean;
  hands: number;
  visits: number;
  seed: number;
}

/** What came of one visit. */
export interface Visit {
  /** How far the pit boss came, as a place in `STAGES`. */
  furthest: number;
  /** The hand after which the player was thrown out, or walked. Null if that didn't happen. */
  thrownOut: number | null;
  walked: number | null;
  /** In smallest bets, with tips taken off. */
  won: number;
  /** Hands dealt, and how many of those the player sat out. */
  hands: number;
  satOut: number;
  tips: number;
  drinks: number;
  /** Times the bet more than doubled. */
  jumps: number;
  /** Tables left for another one. */
  left: number;
  earlyShuffles: number;
}

/** Many visits, added up. */
export interface Visits {
  visits: number;
  /** How many visits got at least this far, for each of `STAGES`. */
  reached: number[];
  thrownOut: number;
  walked: number;
  /** After which hand each of them was thrown out. */
  thrownOutAfter: Record<number, number>;
  won: number;
  hands: number;
  satOut: number;
  tips: number;
  drinks: number;
  jumps: number;
  left: number;
  earlyShuffles: number;
}

/** A player at one table with a pit boss, for as many hands as a level has or until it's over. */
export function playVisits(options: VisitOptions): Visits {
  const all: Visits = {
    visits: options.visits,
    reached: STAGES.map(() => 0),
    thrownOut: 0,
    walked: 0,
    thrownOutAfter: {},
    won: 0,
    hands: 0,
    satOut: 0,
    tips: 0,
    drinks: 0,
    jumps: 0,
    left: 0,
    earlyShuffles: 0,
  };
  for (let one = 0; one < options.visits; one++) {
    const visit = playVisit(options, options.seed + one);
    for (let stage = 0; stage <= visit.furthest; stage++) all.reached[stage]! += 1;
    if (visit.thrownOut !== null) {
      all.thrownOut += 1;
      all.thrownOutAfter[visit.thrownOut] = (all.thrownOutAfter[visit.thrownOut] ?? 0) + 1;
    }
    if (visit.walked !== null) all.walked += 1;
    for (const what of ADDED_UP) all[what] += visit[what];
  }
  return all;
}

const ADDED_UP = [
  'won',
  'hands',
  'satOut',
  'tips',
  'drinks',
  'jumps',
  'left',
  'earlyShuffles',
] as const satisfies readonly (keyof Visit & keyof Visits)[];

export function playVisit(options: Omit<VisitOptions, 'visits' | 'seed'>, seed: number): Visit {
  const { setting, skill, bets, levers, heat: watched, hands } = options;
  const { smallestBet } = setting;
  const game = new SimulatedGame(setting, skill, ENDLESS, seed);
  const { table, seat } = game;
  let heat = newHeat();
  const visit: Visit = {
    furthest: 0,
    thrownOut: null,
    walked: null,
    won: 0,
    hands: 0,
    satOut: 0,
    tips: 0,
    drinks: 0,
    jumps: 0,
    left: 0,
    earlyShuffles: 0,
  };
  let last: Cents = 0;
  let ahead = 0;
  let won = 0;
  /** The next shuffle is the pit boss's idea. */
  let early = false;

  const giveTip = () => {
    act(table, { type: 'change-cash', seat: PLAYER, change: -tipCosts(smallestBet) });
    tip(heat);
    visit.tips += 1;
  };
  const orderDrink = () => {
    if (heat.drinkLasts > 0) return;
    drink(heat);
    visit.drinks += 1;
  };

  /** Whether to sit this one out. Tips and drinks happen along the way. */
  const doSomething = (wants: Cents): boolean => {
    const canSitOut = setting.others > 0;
    if (levers === 'everything') {
      if (heat.tips < 6) giveTip();
      orderDrink();
      return canSitOut && last > smallestBet;
    }
    if (levers === 'skips bad hands') return wants === smallestBet;
    if (levers !== 'some') return false;
    const stage = stageOf(heat);
    if (stage === 'at the table') orderDrink();
    if (stage === 'on the phone') {
      giveTip();
      if (stageOf(heat) === 'on the phone') orderDrink();
    }
    // A hand at a bad count is no loss. With the phone still in his hand, any hand is worth it.
    const cheap = STAGES.indexOf(stageOf(heat)) >= 2 && wants === smallestBet;
    return canSitOut && heat.owes === 0 && (cheap || stageOf(heat) === 'on the phone');
  };

  const lookUp = () => {
    visit.furthest = Math.max(visit.furthest, STAGES.indexOf(stageOf(heat)));
  };

  for (let hand = 1; hand <= hands; hand++) {
    const before = game.shuffles;
    game.getReady();
    if (game.shuffles > before && !early) noticeShuffle(heat);
    early = false;
    const wants = game.wantsToBet;
    const rests = watched && doSomething(wants) && mayRest(heat);
    const bet = rests ? 0 : betFor(bets, setting, wants, last, mayRest(heat));
    if (doublings(last, bet) >= 2) visit.jumps += 1;
    if (watched) noticeBet(heat, { bet, last });
    lookUp();
    const cash = seat.cash;
    game.playRound(undefined, bet);
    ahead += (seat.cash - cash) / smallestBet;
    won += (seat.cash - cash) / smallestBet;
    visit.hands += 1;
    if (bet > 0) {
      last = bet;
    } else {
      visit.satOut += 1;
    }
    if (!watched) continue;
    noticeHand(heat, ahead);
    lookUp();
    if (heat.out) {
      visit.thrownOut = hand;
      break;
    }
    if (levers === 'walks' && stageOf(heat) === 'on the phone') {
      visit.walked = hand;
      break;
    }
    if (levers === 'leaves bad shoes' && game.thinksTrue < 0) {
      heat = leaveTable(heat);
      visit.left += 1;
      last = 0;
      ahead = 0;
      // Another table has another shoe.
      act(table, { type: 'call-shuffle' });
      continue;
    }
    if (shufflesEarly(heat, table)) {
      act(table, { type: 'call-shuffle' });
      visit.earlyShuffles += 1;
      early = true;
    }
  }
  visit.won = won - (visit.tips * tipCosts(smallestBet)) / smallestBet;
  return visit;
}

function betFor(
  bets: Bets,
  { smallestBet, others }: Setting,
  wants: Cents,
  last: Cents,
  mayRest: boolean,
): Cents {
  switch (bets) {
    case 'to the letter':
      return wants;
    case 'one step at a time': {
      let bet = wants;
      while (doublings(last, bet) > 1) bet /= 2;
      return last === 0 ? smallestBet : bet;
    }
    case 'smallest, then eight times':
      return last === smallestBet ? 8 * smallestBet : smallestBet;
    case 'only at good counts':
      if (wants > smallestBet) return 8 * smallestBet;
      // The dealer wants a bet now and then, and nobody deals to an empty table.
      return others > 0 && mayRest ? 0 : smallestBet;
    case 'nearly two steps at a time': {
      const ladder = [1, 3, 7, 15].map((bets) => bets * smallestBet);
      const wanted = Math.round(Math.log2(wants / smallestBet));
      return ladder[Math.min(wanted, ladder.indexOf(last) + 1)]!;
    }
    case 'always the smallest':
      return smallestBet;
  }
}
