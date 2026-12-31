import { describe, expect, test } from 'vitest';
import { dollars } from '../../engine/money.ts';
import { RENO } from '../../engine/rules.ts';
import { heatAt, type Heat } from '../../heat/heat.ts';
import type { Note } from '../../progress/note.ts';
import type { SittingOptions } from './sitting.ts';
import { aids, dealt, EVERY_HAND } from './testing/sit-down.ts';

/** Nineteen against seventeen, again and again. Each hand brings the count down by 2. */
const WINS = `${'10 J 9 7 Q K 9 7 '.repeat(3)} 10 J 9 7`;
/** Never by itself in these tests, except before a shuffle. */
const SELDOM = { ...EVERY_HAND, every: 50, trueCount: null };

function atALevel(change: Partial<SittingOptions> = {}, shoe = WINS) {
  return dealt(shoe, {
    level: { aids: () => aids('gone'), isOver: () => false },
    aids: aids('gone'),
    checks: SELDOM,
    heat: true,
    ...change,
  });
}

/** Bets the smallest bet and stands on whatever comes. */
function playHands(table: ReturnType<typeof dealt>, hands: number): void {
  for (let hand = 0; hand < hands; hand++) {
    table.bet();
    table.sitting.play('stand');
    table.settle();
  }
}

/** The cut card comes out in the fifth hand. */
const SHORT = { ...RENO, dealtBeforeShuffle: 0.18 };

const checksIn = (notes: Note[]) =>
  notes.flatMap((note) => (note.type === 'count-check' ? [note.question] : []));

describe('walking away from a level', () => {
  test('asks for the count first, and only then lets the player go with all of their cash', () => {
    const table = atALevel();
    playHands(table, 2);
    table.sitting.pull('walk away');
    expect(table.sitting.view).toMatchObject({
      step: 'check',
      check: { question: 'running count' },
      over: null,
    });
    // There's no way around it: nothing else can be done until there's an answer.
    table.sitting.carryOn();
    table.sitting.deal();
    table.sitting.pull('walk away');
    expect(table.sitting.view.step).toBe('check');
    table.sitting.answer(3);
    expect(table.sitting.view.check!.verdict!.grade).toMatchObject({ right: false, best: -4 });
    expect(checksIn(table.notes)).toEqual(['running count']);
    table.sitting.carryOn();
    expect(table.sitting.view).toMatchObject({
      step: 'over',
      over: { how: 'walked', cash: dollars(2_050), won: dollars(50) },
    });
  });

  test('gives back a bet that hasn’t been dealt yet', () => {
    const table = atALevel();
    playHands(table, 1);
    table.sitting.addChip(dollars(100));
    expect(table.sitting.cashInHand).toBe(dollars(2_025));
    table.sitting.pull('walk away');
    table.settle();
    table.sitting.answer(-2);
    table.sitting.carryOn();
    expect(table.sitting.view.over).toMatchObject({ cash: dollars(2_025) });
  });

  test('doesn’t ask again when the count has just been given, or before the first card', () => {
    const untouched = atALevel();
    untouched.sitting.pull('walk away');
    expect(untouched.sitting.view.step).toBe('over');

    const table = atALevel({ checks: EVERY_HAND });
    playHands(table, 1);
    table.sitting.answer(-2);
    table.sitting.carryOn();
    table.sitting.pull('walk away');
    expect(table.sitting.view.step).toBe('over');
    expect(checksIn(table.notes)).toHaveLength(1);
  });

  test('hands the next table how many hands there are until the count is asked for', () => {
    const table = atALevel();
    playHands(table, 3);
    expect(table.sitting.handsToGo).toBe(47);
    const next = atALevel({ handsToGo: 2 });
    playHands(next, 1);
    expect(next.sitting.view.step).toBe('bet');
    playHands(next, 1);
    expect(next.sitting.view.step).toBe('check');
  });
});

describe('leaving in the middle of a shoe', () => {
  /** What the next table is told, after this many hands of a shoe that lasts five. */
  const left = (hands: number, change: Partial<SittingOptions>, leave = true) => {
    let shuffles = 0;
    const table = atALevel({ rules: SHORT, ...change, onShuffled: () => (shuffles += 1) });
    playHands(table, hands);
    const answer = () => {
      if (table.sitting.view.step !== 'check') return;
      table.sitting.answer(0);
      table.sitting.carryOn();
      table.settle();
    };
    answer();
    if (leave) table.sitting.pull('walk away');
    answer();
    const { over } = table.sitting.view;
    return [over?.how, table.sitting.midShoe, shuffles];
  };
  const out: Heat = { ...heatAt('on the phone'), suspicion: 99 };

  test('is known as that, for whoever walks and for whoever is thrown out', () => {
    expect(left(1, {})).toEqual(['walked', true, 1]);
    expect(left(4, {})).toEqual(['walked', true, 1]);
    expect(left(1, { remembered: out }, false)).toEqual(['thrown out', true, 1]);
  });

  test('isn’t that once the shoe is over, or when the level is', () => {
    // After five hands the dealer has shuffled again, and nothing has been played from that yet.
    expect(left(5, {})).toEqual(['walked', true, 2]);
    // Thrown out after the last hand of a shoe, they've seen all of it.
    const short = { rules: { ...RENO, dealtBeforeShuffle: 0.03 } };
    expect(left(1, { remembered: out, ...short }, false)).toEqual(['thrown out', false, 1]);
    const level = { aids: () => aids('gone'), isOver: () => true };
    expect(left(5, { level }, false)).toEqual(['done', false, 1]);
    // Nobody has left yet.
    expect(left(2, {}, false)).toEqual([undefined, false, 1]);
  });
});

describe('a count check in a level', () => {
  const extras = (notes: Note[]) =>
    notes.flatMap((note) => (note.type === 'count-check' ? [note.extra] : []));
  const answers = (table: ReturnType<typeof dealt>, answer: number) => {
    table.sitting.answer(answer);
    table.sitting.carryOn();
    table.settle();
  };

  test('is written down as an extra one after sitting out, and on walking away', () => {
    // Everybody has a 20 all the time, and somebody else has to be there to sit out.
    const checks = { ...EVERY_HAND, trueCount: null };
    const table = atALevel({ checks, others: 1 }, 'K Q J 10 '.repeat(4));
    const handAndAnswer = () => {
      table.settle();
      answers(table, table.sitting.saved.count.running);
      return extras(table.notes).at(-1);
    };
    const playOne = () => {
      table.bet();
      table.sitting.play('stand');
      return handAndAnswer();
    };
    expect(playOne()).toBe(false);
    table.sitting.pull('sit out');
    expect(handAndAnswer()).toBe(true);
    // The next one they bet on is an ordinary one again.
    expect(playOne()).toBe(false);
    expect(extras(table.notes)).toHaveLength(3);

    const leaves = atALevel();
    playHands(leaves, 1);
    leaves.sitting.pull('walk away');
    answers(leaves, -2);
    expect(extras(leaves.notes)).toEqual([true]);
  });

  test('isn’t an extra one for somebody who’s thrown out after a hand', () => {
    const table = atALevel({ remembered: { ...heatAt('on the phone'), suspicion: 99 } });
    playHands(table, 1);
    answers(table, -2);
    expect(extras(table.notes)).toEqual([false]);
  });
});

describe('being thrown out of a level', () => {
  const onTheWayOut: Heat = { ...heatAt('on the phone'), suspicion: 99 };

  test('asks for the count of that hand too, before the door closes', () => {
    const table = atALevel({ remembered: onTheWayOut });
    playHands(table, 1);
    expect(table.sitting.view).toMatchObject({ step: 'check', over: null });
    table.sitting.answer(-2);
    table.sitting.carryOn();
    expect(table.sitting.view).toMatchObject({
      step: 'over',
      over: { how: 'thrown out', cash: dollars(2_025) },
    });
    expect(checksIn(table.notes)).toEqual(['running count']);
    // They've been told about it all along, so the next pit boss knows.
    expect(table.sitting.remembered.reason).toBe('known');
  });

  test('is as it was at a table that’s no level: nobody asks', () => {
    const table = dealt(WINS, { checks: EVERY_HAND, heat: true, remembered: onTheWayOut });
    playHands(table, 1);
    expect(table.sitting.view).toMatchObject({ step: 'over', over: { how: 'thrown out' } });
    expect(checksIn(table.notes)).toEqual([]);
  });
});

describe('the end of a level', () => {
  test('comes at a shuffle, once the count has been given, and not before', () => {
    const asked: number[] = [];
    const table = atALevel({
      rules: SHORT,
      heat: false,
      level: {
        aids: () => aids('gone'),
        isOver: () => {
          asked.push(checksIn(table.notes).length);
          return asked.length > 1;
        },
      },
    });
    const playAShoe = () => {
      playHands(table, 5);
      expect(table.sitting.view.step).toBe('check');
      table.sitting.answer(-10);
      table.sitting.carryOn();
      table.settle();
    };
    playAShoe();
    // Not long enough yet, so it's shuffled and goes on.
    expect(asked).toEqual([1]);
    expect(table.sitting.view.step).toBe('bet');
    playAShoe();
    expect(asked).toEqual([1, 2]);
    const { over } = table.sitting.view;
    expect(over).toMatchObject({ how: 'done', hurry: null, cash: dollars(2_250) });
    expect(table.sitting.cashInHand).toBe(dollars(2_250));
  });
});

describe('a hand', () => {
  test('is on the table from the moment it’s dealt until its cards are gone', () => {
    const table = atALevel({ checks: EVERY_HAND });
    const inHand: [string, boolean][] = [];
    const now = () => inHand.push([table.sitting.view.step, table.sitting.view.inHand]);
    now();
    table.sitting.addChip(dollars(25));
    now();
    table.sitting.deal();
    now();
    table.settle();
    now();
    table.sitting.play('stand');
    now();
    table.settle();
    now();
    table.sitting.answer(-2);
    table.sitting.carryOn();
    now();
    expect(inHand).toEqual([
      ['bet', false],
      ['bet', false],
      ['watch', true],
      ['play', true],
      ['watch', true],
      ['check', false],
      ['bet', false],
    ]);
  });
});

describe('an aid that goes away in the middle of a level', () => {
  test('is asked about before every hand, and its going is said once', () => {
    let hands = 0;
    const table = atALevel({
      aids: aids('always'),
      level: {
        aids: () => aids('gone', { 'running count': hands < 2 ? 'always' : 'on request' }),
        isOver: () => false,
      },
      onNote: ({ type }) => (hands += type === 'bet' ? 1 : 0),
    });
    const now = () => {
      const { aids, canAskFor, nowOnRequest } = table.sitting.view;
      return [aids.running, canAskFor, nowOnRequest];
    };
    table.bet();
    expect(now()).toEqual([-2, [], []]);
    table.sitting.play('stand');
    table.settle();
    expect(now()).toEqual([-2, [], []]);
    playHands(table, 1);
    // Now it's gone, but it can be asked for.
    expect(now()).toEqual([null, ['running count'], ['running count']]);
    expect(table.sitting.view.says.words).toContain('The running count is hidden now.');
    table.bet();
    expect(now()).toEqual([null, ['running count'], []]);
    table.sitting.play('stand');
    table.settle();
    expect(now()).toEqual([null, ['running count'], []]);
  });
});

describe('help with an answer', () => {
  /** Whether each answer was given with its aid on the table. */
  const aided = (notes: Note[]) =>
    notes.flatMap((note) => ('aided' in note ? [`${note.type}: ${note.aided}`] : []));
  const checks = { ...EVERY_HAND, trueCount: 'every chance' } as const;
  // Fourteen, and then the dealer draws to 21. A count of 5 with two decks to go, so it's divided.
  const LOW = '10 6 2 5 2 4 6 10 6 2 5 5 5';

  test('is written down with the bet, the play and the true count', () => {
    const all = (setting: 'always' | 'on request' | 'gone') => {
      const table = dealt(LOW, { aids: aids(setting), checks });
      table.bet();
      table.sitting.play('stand');
      table.settle();
      table.sitting.answer(0);
      return aided(table.notes);
    };
    expect(all('always')).toEqual([
      'bet: always there',
      'play: always there',
      'count-check: always there',
    ]);
    const none = ['bet: no', 'play: no', 'count-check: no'];
    expect(all('gone')).toEqual(none);
    // One that nobody has asked for is no help.
    expect(all('on request')).toEqual(none);
  });

  test('is written down with insurance, which is part of the play advice', () => {
    const answered = (setting: 'always' | 'on request', asks = false) => {
      const table = dealt('10 A 9 7', { aids: aids(setting) });
      table.bet();
      if (asks) table.sitting.askFor('play advice');
      table.sitting.insure(false);
      return aided(table.notes).at(-1);
    };
    expect(answered('always')).toBe('insurance: always there');
    expect(answered('on request')).toBe('insurance: no');
    expect(answered('on request', true)).toBe('insurance: asked for');
  });

  test('that was asked for counts for the next move, and for a true count all through the hand', () => {
    const table = dealt(LOW, { aids: aids('on request'), checks });
    // Somebody who can't divide would ask before the hand, and work it out from there.
    table.sitting.askFor('true count');
    table.sitting.askFor('bet advice');
    table.bet();
    table.sitting.askFor('play advice');
    table.sitting.play('hit');
    table.settle();
    table.sitting.play('stand');
    table.settle();
    table.sitting.answer(0);
    expect(aided(table.notes)).toEqual([
      'bet: asked for',
      'play: asked for',
      'play: no',
      'count-check: asked for',
    ]);
    table.sitting.carryOn();
    // The next hand starts with a clean slate.
    table.bet();
    table.sitting.play('stand');
    table.settle();
    table.sitting.answer(0);
    expect(aided(table.notes).slice(4)).toEqual(['bet: no', 'play: no', 'count-check: no']);
  });
});

test('chips for somebody who has run out are written down as given, and aren’t won', () => {
  const table = atALevel({ brings: dollars(25), cash: dollars(1_000) }, '10 J 7 9 Q K 7 9');
  playHands(table, 1);
  expect(table.sitting.view).toMatchObject({ step: 'broke', cash: 0 });
  table.sitting.buyIn();
  expect(table.sitting.view).toMatchObject({ step: 'bet', cash: dollars(1_000) });
  expect(table.notes.at(-1)).toEqual({ type: 'bought-in', cash: dollars(1_000) });
  table.sitting.pull('walk away');
  table.sitting.answer(0);
  table.sitting.carryOn();
  expect(table.sitting.view.over).toMatchObject({ cash: dollars(1_000), won: dollars(-25) });
});

test('somebody who’s broke when enough has been graded is done, and doesn’t have to borrow', () => {
  const ends = (isOver: boolean) => {
    const level = { aids: () => aids('gone'), isOver: () => isOver };
    const table = atALevel({ brings: dollars(25), level }, '10 J 7 9 Q K 7 9');
    playHands(table, 1);
    return table;
  };
  expect(ends(false).sitting.view.step).toBe('broke');
  // The count comes first, as whenever somebody gets up.
  const { sitting, notes } = ends(true);
  expect(sitting.view.step).toBe('check');
  sitting.answer(-2);
  sitting.carryOn();
  expect(sitting.view).toMatchObject({ step: 'over', over: { how: 'done', cash: 0 } });
  expect(notes.filter(({ type }) => type === 'bought-in')).toEqual([]);
});

test('a bet is written down with whether they could have raised: from twice the smallest bet', () => {
  const couldRaise = (brings: number) => {
    const table = atALevel({ brings: dollars(brings) });
    table.bet();
    return table.notes.flatMap((note) => (note.type === 'bet' ? [note.canRaise] : []));
  };
  expect([25, 49, 50, 500].map(couldRaise)).toEqual([[false], [false], [true], [true]]);
});

test('a bet is written down with the count it was made at, and 0 before a shuffle', () => {
  // Six low cards a hand, and after the first the true count is 3.
  const table = atALevel({ checks: null }, '5 6 4 6 2 3 3');
  table.bet();
  table.sitting.play('hit');
  table.settle();
  table.sitting.play('stand');
  table.settle();
  table.bet();
  const counts = table.notes.flatMap((note) => (note.type === 'bet' ? [note.count] : []));
  expect(counts).toEqual([0, 3]);
});

test('matchsticks are never called dollars, on the table or by a screen reader', () => {
  const table = atALevel({
    money: 'matchsticks',
    rules: SHORT,
    smallestBet: dollars(2),
    brings: dollars(200),
    aids: aids('always'),
    level: { aids: () => aids('always'), isOver: () => true },
    heat: false,
  });
  const heard: string[] = [];
  table.sitting.subscribe(() => heard.push(table.sitting.view.says.words));
  playHands(table, 5);
  table.sitting.answer(-10);
  table.sitting.carryOn();
  expect(table.sitting.view.step).toBe('over');
  const all = heard.join(' ');
  // The chips on offer are for $25 tables, so that's what's bet here.
  expect(all).toContain('Bet: 25 matchsticks.');
  expect(all).toContain('You win 25 matchsticks, 19 against 17.');
  expect(all).toContain('Advice: bet 2 matchsticks.');
  expect(all).toContain('You have 325 matchsticks, up 125.');
  expect(all).not.toContain('$');
});

describe('the decks left, beside the true count', () => {
  const both = { ...aids('gone'), 'true count': 'always' } as const;
  const shown = (change: Partial<SittingOptions> = {}) =>
    atALevel({
      level: { aids: () => both, isOver: () => false },
      aids: both,
      showsDecksLeft: true,
      ...change,
    });

  test('are what the true count was divided by, after every card that has landed', () => {
    const table = shown();
    expect(table.sitting.view.aids).toMatchObject({ trueCount: 0, decksLeft: 2 });
    let looked = 0;
    for (let hand = 0; hand < 9; hand++) {
      table.bet();
      const { count } = table.sitting.saved;
      const { trueCount, decksLeft } = table.sitting.view.aids;
      expect(decksLeft).toBe(Math.round(count.cardsLeft / 26) / 2);
      expect(trueCount).toBe(Math.floor(count.running / decksLeft!));
      looked += decksLeft === 2 ? 0 : 1;
      if (table.sitting.view.step === 'play') table.sitting.play('stand');
      table.settle();
      if (table.sitting.view.step === 'check') {
        table.sitting.answer(0);
        table.sitting.carryOn();
      }
    }
    // Some of it with fewer than two left, or it says nothing.
    expect(looked).toBeGreaterThan(2);
    expect(table.sitting.view.says.words).toMatch(
      /True count [+−]?\d+, with (?:1½|1|½) decks? left\./,
    );
  });

  test('are never there without it: not when the count is asked for, and not where nobody asked for them', () => {
    const table = shown({ checks: EVERY_HAND });
    playHands(table, 1);
    expect(table.sitting.view.step).toBe('check');
    expect(table.sitting.view.aids).toMatchObject({ trueCount: null, decksLeft: null });
    expect(shown({ showsDecksLeft: false }).sitting.view.aids).toMatchObject({
      trueCount: 0,
      decksLeft: null,
    });
    const gone = shown({
      level: { aids: () => aids('gone'), isOver: () => false },
      aids: aids('gone'),
    });
    expect(gone.sitting.view.aids).toMatchObject({ trueCount: null, decksLeft: null });
  });
});
