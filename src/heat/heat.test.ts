import { describe, expect, test } from 'vitest';
import {
  doublings,
  drink,
  heatAt,
  hurry,
  isLastHand,
  isNearlyOut,
  leaveTable,
  mayRest,
  missHand,
  newHeat,
  noticeBet,
  noticeHand,
  noticeShuffle,
  shufflesEarly,
  LEVERS,
  STAGES,
  stageOf,
  tip,
  tipCosts,
  wouldHelp,
  type Heat,
  type Stage,
} from './heat.ts';
import { BET_TABLE, chance, dealt, SMALLEST, TOWNS } from './testing/at-a-table.ts';

/** Bets are in smallest bets here, and 0 is a hand that's sat out. */
const bet = (heat: Heat, now: number, last: number) =>
  noticeBet(heat, { bet: now * SMALLEST, last: last * SMALLEST });

/** A whole hand with nothing to see in it, unless the player is ahead. */
function quietHand(heat: Heat, ahead = 0) {
  bet(heat, 1, 1);
  return noticeHand(heat, ahead);
}

function sitOut(heat: Heat) {
  bet(heat, 0, 1);
  return noticeHand(heat, 0);
}

/** How much something takes off, starting from the middle of the scale. */
function takesOff(heat: Heat, change: () => void): number {
  heat.suspicion = 60;
  change();
  return 60 - heat.suspicion;
}

const place = (stage: Stage) => STAGES.indexOf(stage);

describe('a bet', () => {
  test('is noticed when it goes up by two steps of the bet table or more, and never otherwise', () => {
    const noticed = BET_TABLE.flatMap((last) =>
      BET_TABLE.flatMap((now) => {
        const heat = newHeat();
        const said = bet(heat, now, last);
        expect(said === 'jump').toBe(heat.suspicion > 0);
        expect(heat.reason).toBe(said);
        return said ? [`${last} to ${now}`] : [];
      }),
    );
    expect(noticed).toEqual(['1 to 4', '1 to 8', '2 to 8']);
  });

  test('is worse the further it jumps, and the more often one has', () => {
    const jump = (from: number, to: number, before: number) => {
      const heat = { ...newHeat(), jumps: before };
      bet(heat, to, from);
      return heat.suspicion;
    };
    expect(jump(1, 8, 0)).toBeGreaterThan(jump(1, 4, 0));
    expect(jump(1, 16, 0)).toBeGreaterThan(jump(1, 8, 0));
    expect(jump(2, 8, 0)).toBe(jump(1, 4, 0));
    expect(jump(1, 4, 3)).toBeGreaterThan(jump(1, 4, 2));
    const heat = newHeat();
    for (const [last, now] of [
      [1, 8],
      [8, 1],
      [1, 4],
    ] as const)
      bet(heat, now, last);
    expect(heat.jumps).toBe(2);
  });

  test('jumps when it is more than twice the last one, whatever the amounts are', () => {
    const steps = (last: number, now: number) => doublings(last * SMALLEST, now * SMALLEST);
    expect([1, 1.04, 2, 2.04, 4, 4.04].map((now) => steps(1, now))).toEqual([0, 1, 1, 2, 2, 3]);
    // Neither a step that's nearly two, nor anything above the bet table gets around it.
    expect([steps(1, 3), steps(3, 7), steps(4, 15), steps(8, 16), steps(8, 17)]).toEqual([
      2, 2, 2, 1, 2,
    ]);
    expect([steps(8, 800), steps(800, 8), steps(0, 8)]).toEqual([7, 0, 0]);
  });

  test('is compared with the last real one, so there is nothing to a first bet or to a rest', () => {
    const first = newHeat();
    expect(bet(first, 8, 0)).toBeNull();
    expect(first.suspicion).toBe(0);
    const rested = newHeat();
    bet(rested, 0, 4);
    expect(bet(rested, 8, 4)).toBeNull();
    expect(bet(rested, 8, 1)).toBe('jump');
  });
});

describe('the pit boss', () => {
  test('takes one step in a hand at the most, however big the jump', () => {
    const next = STAGES.slice(0, 4).map((stage) => {
      const heat = heatAt(stage);
      bet(heat, 1_000, 1);
      noticeHand(heat, 0);
      return stageOf(heat);
    });
    expect(next).toEqual(['glancing', 'closer', 'at the table', 'on the phone']);
  });

  test('is on the phone for two more hands the first time, and for one after that', () => {
    const handsLeft = (calls: number) => {
      const heat: Heat = { ...heatAt('at the table'), calls };
      const seen: string[] = [];
      bet(heat, 8, 1);
      expect([stageOf(heat), heat.out, heat.calls]).toEqual(['on the phone', false, calls + 1]);
      noticeHand(heat, 0);
      for (let hand = 0; hand < 9 && !heat.out; hand++) {
        seen.push(isNearlyOut(heat) ? 'nearly out' : stageOf(heat));
        quietHand(heat);
      }
      return seen;
    };
    expect(handsLeft(0)).toEqual(['on the phone', 'nearly out']);
    expect(handsLeft(1)).toEqual(['nearly out']);
    expect(handsLeft(5)).toEqual(['nearly out']);
    // Only picking up the phone counts as a call, and not a jump at any other moment.
    const calls = STAGES.map((stage) => {
      const heat: Heat = { ...heatAt(stage), calls: 0 };
      bet(heat, 4, 1);
      return heat.calls;
    });
    expect(calls).toEqual([0, 0, 0, 1, 0]);
    // Before the call there's nothing to be nearly out of.
    expect(STAGES.slice(0, 4).some((stage) => isNearlyOut(heatAt(stage)))).toBe(false);
  });

  test('has the player thrown out for one more jump during the call', () => {
    const heat = heatAt('on the phone');
    bet(heat, 4, 1);
    // The hand is played to its end first.
    expect(heat.out).toBe(false);
    noticeHand(heat, 0);
    expect(heat.out).toBe(true);
  });

  test('loses interest a little with every quiet hand, until there is none left', () => {
    const heat = heatAt('at the table');
    const stages = new Set<Stage>();
    let before = heat.suspicion;
    for (let hand = 0; hand < 60; hand++) {
      expect(quietHand(heat)).toBeNull();
      expect(heat.suspicion).toBeLessThanOrEqual(Math.max(0, before - 1));
      before = heat.suspicion;
      stages.add(stageOf(heat));
    }
    expect([...stages]).toEqual(['at the table', 'closer', 'glancing', 'elsewhere']);
    expect(heat.suspicion).toBe(0);
  });

  test('notices somebody who has won a lot for a long time, and comes closer, but no further', () => {
    const furthest = (hands: number, ahead: number) => {
      const heat = newHeat();
      const said = new Set<string | null>();
      let most = 0;
      for (let hand = 0; hand < hands; hand++) {
        said.add(quietHand(heat, ahead));
        most = Math.max(most, place(stageOf(heat)));
      }
      return [STAGES[most], [...said].at(-1), heat.reason];
    };
    expect(furthest(400, 15)).toEqual(['closer', 'winning', 'winning']);
    expect(furthest(400, 5_000)).toEqual(['closer', 'winning', 'winning']);
    expect(furthest(400, 14)).toEqual(['elsewhere', null, null]);
    expect(furthest(14, 5_000)).toEqual(['elsewhere', null, null]);
    expect(furthest(15, 5_000)).toEqual(['elsewhere', 'winning', 'winning']);
    // Once the pit boss is closer than that for another reason, winning changes nothing either way.
    const [winner, loser] = [500, -500].map((ahead) => {
      const heat: Heat = { ...heatAt('at the table'), hands: 30 };
      expect(quietHand(heat, ahead)).toBeNull();
      return heat.suspicion;
    });
    expect(winner).toBe(loser);
  });

  test('never does more than come closer to a player who goes up one step at a time', () => {
    const random = chance(7);
    const heat = newHeat();
    let [last, ahead, most] = [1, 0, 0];
    for (let hand = 0; hand < 20_000; hand++) {
      const now = random() < 0.4 ? Math.min(last * 2, 64) : random() < 0.5 ? 1 : last;
      bet(heat, now, last);
      ahead += random() < 0.5 ? now : -now;
      noticeHand(heat, ahead);
      last = now;
      most = Math.max(most, place(stageOf(heat)));
    }
    expect([STAGES[most], heat.jumps]).toEqual(['closer', 0]);
  });

  test('goes through every stage with a player who jumps over and over, and then it is over', () => {
    const heat = newHeat();
    const seen: Stage[] = [];
    let last = 1;
    let hands = 0;
    for (; hands < 100 && !heat.out; hands++) {
      const now = last === 1 ? 8 : 1;
      bet(heat, now, last);
      if (seen.at(-1) !== stageOf(heat)) seen.push(stageOf(heat));
      noticeHand(heat, 0);
      last = now;
    }
    // Now and then he steps back in between, but he never skips a stage on the way there.
    const first = STAGES.map((stage) => seen.indexOf(stage));
    expect(first.slice(1)).toEqual(first.slice(1).toSorted((one, other) => one - other));
    expect(first.slice(1)).not.toContain(-1);
    expect(hands).toBeGreaterThanOrEqual(5);
    expect(hands).toBeLessThanOrEqual(20);
  });
});

describe('something to do about it', () => {
  test('each gets a pit boss off the phone, the first time', () => {
    const levers: ((heat: Heat) => void)[] = [tip, drink, sitOut];
    const after = levers.map((lever) => {
      const heat = heatAt('on the phone');
      lever(heat);
      return stageOf(heat);
    });
    expect(after).toEqual(['at the table', 'at the table', 'at the table']);
  });

  test('a tip costs one smallest bet and does less every time', () => {
    expect(tipCosts(SMALLEST)).toBe(SMALLEST);
    const heat = newHeat();
    const tips = Array.from({ length: 6 }, () => takesOff(heat, () => tip(heat)));
    expect(tips[0]).toBeGreaterThan(8);
    for (const [index, more] of tips.slice(1).entries()) {
      expect(more).toBeGreaterThan(0);
      expect(more).toBeLessThan(tips[index]! * 0.8);
    }
    expect(heat.tips).toBe(6);
  });

  test('a drink works at once and for the next four hands, and the second one less', () => {
    const heat = newHeat();
    const plain = takesOff(heat, () => quietHand(heat));
    const round = () => {
      const atOnce = takesOff(heat, () => drink(heat));
      const hands = Array.from({ length: 5 }, () => takesOff(heat, () => quietHand(heat)) - plain);
      return { atOnce, hands };
    };
    const [first, second] = [round(), round()];
    expect(first.atOnce).toBeGreaterThan(second.atOnce);
    expect(second.atOnce).toBeGreaterThan(0);
    expect(first.hands.map((more) => more > 0)).toEqual([true, true, true, true, false]);
    expect(first.hands[0]).toBeGreaterThan(second.hands[0]!);
    expect(second.hands.map((more) => more > 0)).toEqual([true, true, true, true, false]);
    expect(heat.drinks).toBe(2);
  });

  test('a hand sat out cools things, and one right after it less, and after that the dealer wants bets', () => {
    const heat = newHeat();
    const plain = takesOff(heat, () => quietHand(heat));
    const rest = () => {
      expect(mayRest(heat)).toBe(true);
      return takesOff(heat, () => sitOut(heat)) - plain;
    };
    const [first, second] = [rest(), rest()];
    expect(first).toBeGreaterThan(second);
    expect(second).toBeGreaterThan(0);
    // Three hands played for every one that was sat out.
    const waits = Array.from({ length: 4 }, () => {
      const may = mayRest(heat);
      quietHand(heat);
      return may;
    });
    expect(waits).toEqual([false, false, false, true]);
    for (let hand = 0; hand < 6; hand++) quietHand(heat);
    // It works again as it did, only not quite as well.
    const again = rest();
    expect(again).toBeGreaterThan(second);
    expect(again).toBeLessThan(first);
    expect(heat.rests).toBe(3);
  });

  test('a hand that nobody watched counts as played, and as nothing else', () => {
    const heat: Heat = { ...heatAt('closer'), owes: 6, hands: 4, sinceShuffle: 0 };
    for (let hand = 0; hand < 7; hand++) missHand(heat);
    expect(heat).toEqual({ ...heatAt('closer'), owes: 0, hands: 11, sinceShuffle: 7 });
  });
});

test('a hand sat out holds up a phone call, however often that has been done', () => {
  const heat: Heat = { ...heatAt('on the phone'), suspicion: 98, rests: 40 };
  sitOut(heat);
  sitOut(heat);
  expect([stageOf(heat), heat.out]).toEqual(['on the phone', false]);
  quietHand(heat);
  expect(heat.out).toBe(true);
});

test('the last hand is known before it is played, and while it is', () => {
  const at = (change: Partial<Heat>): Heat => ({ ...heatAt('on the phone'), ...change });
  expect([isNearlyOut(at({ suspicion: 94 })), isNearlyOut(at({ suspicion: 96 }))]).toEqual([
    false,
    true,
  ]);
  // A drink that isn't empty yet puts it off, and that isn't worth a warning.
  expect(isNearlyOut(at({ suspicion: 98, drinks: 1, drinkLasts: 2 }))).toBe(false);
  // A jump during the call makes any hand the last one, and sitting it out makes none.
  const jumped = at({ suspicion: 94 });
  bet(jumped, 8, 1);
  const rested = at({ suspicion: 98 });
  bet(rested, 0, 1);
  const quiet = at({ suspicion: 94 });
  bet(quiet, 1, 1);
  expect([jumped, rested, quiet].map(isLastHand)).toEqual([true, false, false]);
  // Asking changes nothing.
  expect(quiet).toEqual({ ...at({ suspicion: 94 }), began: 4 });
});

test('what would keep a player in for one more hand is known, and changes nothing by itself', () => {
  const left = (change: Partial<Heat>) => {
    const heat: Heat = { ...heatAt('on the phone'), suspicion: 98, ...change };
    const before = { ...heat };
    const helps = LEVERS.filter((lever) => wouldHelp(heat, lever));
    expect(heat).toEqual(before);
    // And it's true: each of them, tried.
    for (const lever of LEVERS.slice(1)) {
      const tried = { ...heat };
      if (lever === 'tip') tip(tried);
      if (lever === 'drink') drink(tried);
      if (lever === 'sit out') sitOut(tried);
      else quietHand(tried);
      expect([lever, !tried.out]).toEqual([lever, helps.includes(lever)]);
    }
    return helps;
  };
  expect(left({})).toEqual(['walk away', 'sit out', 'tip', 'drink']);
  expect(left({ tips: 6 })).toEqual(['walk away', 'sit out', 'drink']);
  expect(left({ tips: 6, drinks: 9 })).toEqual(['walk away', 'sit out']);
});

describe('an early shuffle', () => {
  test('comes once half as many cards are out as usual, with the pit boss at the table or on the phone', () => {
    const early = (rules: (typeof TOWNS)['reno'], share: number) =>
      STAGES.filter((stage) => shufflesEarly(heatAt(stage), dealt(rules, share)));
    for (const rules of Object.values(TOWNS)) {
      expect(early(rules, 0.45)).toEqual([]);
      expect(early(rules, 0.5)).toEqual(['at the table', 'on the phone']);
      expect(early(rules, 0.95)).toEqual(['at the table', 'on the phone']);
    }
  });

  test('is not called for when the cut card is out, because then there is one anyway', () => {
    const table = dealt(TOWNS.reno, 1);
    table.shuffleDue = true;
    expect(shufflesEarly(heatAt('at the table'), table)).toBe(false);
  });
});

describe('leaving a table', () => {
  /** What's left after a visit to one table, left right after a shuffle or in between. */
  const visit = (heat: Heat, when: 'after the shuffle' | 'in between', hands: number): Heat => {
    for (let hand = 0; hand < hands; hand++) quietHand(heat);
    noticeShuffle(heat);
    if (when === 'in between') quietHand(heat);
    return leaveTable(heat);
  };

  test('takes half of the heat along, and starts everything else again', () => {
    const heat: Heat = {
      ...heatAt('at the table'),
      hands: 40,
      sinceShuffle: 2,
      jumps: 4,
      tips: 3,
      drinks: 2,
      rests: 5,
      owes: 1,
      drinkLasts: 3,
      calls: 1,
      reason: 'jump',
    };
    expect(leaveTable(heat)).toEqual({ ...newHeat(), suspicion: 40 });
    // It's the old one that's left behind, and it doesn't change.
    expect(heat.tips).toBe(3);
  });

  test('in a hurry is noticed from the second time in a row, and more each time', () => {
    for (const when of ['after the shuffle', 'soon'] as const) {
      const again = (heat: Heat) =>
        visit(heat, when === 'soon' ? 'in between' : 'after the shuffle', 1);
      const once = again(newHeat());
      expect([once.suspicion, once.reason]).toEqual([0, null]);
      const twice = again(once);
      expect([stageOf(twice), twice.reason]).toEqual(['glancing', 'leaving']);
      let more = twice;
      for (let table = 0; table < 3; table++) more = again(more);
      expect(more.suspicion).toBeGreaterThan(twice.suspicion);
      for (let table = 0; table < 5; table++) more = again(more);
      // The call has only just begun, so there's still something to be done about it.
      expect([stageOf(more), isNearlyOut(more)]).toEqual(['on the phone', false]);
      // A longer stay makes up for half of one. So every other table isn't a way around it either.
      const stay = (heat: Heat) => visit(heat, 'in between', 20);
      expect(stay(stay(once)).hurried).toBe(0);
      let other = newHeat();
      for (let table = 0; table < 6; table++) other = again(stay(other));
      expect(other.reason).toBe('leaving');
      expect(stageOf(other)).not.toBe('elsewhere');
    }
  });

  test('is in a hurry right after a shuffle, or before ten hands', () => {
    const left = (hands: number, sinceShuffle: number) =>
      hurry({ ...newHeat(), hands, sinceShuffle });
    expect([left(9, 4), left(10, 4), left(30, 0), left(3, 0), left(0, 0)]).toEqual([
      'soon',
      null,
      'after a shuffle',
      'after a shuffle',
      null,
    ]);
  });

  test('after a shuffle is a hurry however long the stay was, until the next hand', () => {
    const heat = newHeat();
    for (let hand = 0; hand < 20; hand++) quietHand(heat);
    expect(hurry(heat)).toBeNull();
    noticeShuffle(heat);
    expect(hurry(heat)).toBe('after a shuffle');
    quietHand(heat);
    expect(hurry(heat)).toBeNull();
  });

  test('without having played there changes nothing at all', () => {
    const heat: Heat = { ...heatAt('on the phone'), hurried: 3, tips: 2 };
    let next = heat;
    for (let table = 0; table < 4; table++) next = visit(next, 'after the shuffle', 0);
    expect(next).toEqual(heat);
  });

  test('after being thrown out is no way to be forgotten', () => {
    const heat = heatAt('on the phone');
    while (!heat.out) quietHand(heat);
    const next = leaveTable(heat);
    expect([stageOf(next), next.reason, next.out]).toEqual(['closer', 'known', false]);
  });

  test('is never the last word: after enough of being thrown out, somebody who stays can stay', () => {
    // They've left eight tables early, so the next pit boss is on the phone from the start.
    let heat: Heat = { ...newHeat(), hurried: 8, suspicion: 90 };
    const stays: number[] = [];
    for (let table = 0; table < 5; table++) {
      while (!heat.out && heat.hands < 60) quietHand(heat);
      stays.push(heat.hands);
      // It wasn't their idea to leave, however soon it was.
      expect(leaveTable(heat).hurried).toBeLessThan(Math.max(1, heat.hurried));
      heat = leaveTable(heat);
    }
    expect(stays[0]).toBeLessThan(10);
    expect(stays.slice(2)).toEqual([60, 60, 60]);
  });
});

test('a table can be opened at any stage, for trying it out', () => {
  expect(STAGES.map((stage) => stageOf(heatAt(stage)))).toEqual([...STAGES]);
  // A call that's under way has been made, so the next one is the second.
  expect(STAGES.map((stage) => heatAt(stage).calls)).toEqual([0, 0, 0, 0, 1]);
  // Each lasts at least one hand, but for the last, which goes on to the door.
  const after = STAGES.map((stage) => {
    const heat = heatAt(stage);
    quietHand(heat);
    return stageOf(heat);
  });
  expect(after).toEqual([...STAGES]);
});
