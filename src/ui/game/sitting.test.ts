import { describe, expect, test } from 'vitest';
import type { Card } from '../../engine/card.ts';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { seededRandom, shuffle } from '../../engine/shuffle.ts';
import { ranksIn, stackedShoe } from '../../engine/testing/stacked.ts';
import { heatAt, LEVERS, STAGES } from '../../heat/heat.ts';
import type { CheckRules } from '../../progress/count-check.ts';
import { findLevel } from '../../progress/levels.ts';
import type { Note } from '../../progress/note.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import { Sitting, type SittingOptions, type View } from './sitting.ts';
import { StandIn } from './stand-in.ts';
import { aids, anything, dealt, EVERY_HAND, options } from './testing/sit-down.ts';

/** Counts by hand, so that this doesn't lean on the code it checks. */
function worth({ rank }: Card): number {
  if (['2', '3', '4', '5', '6'].includes(rank)) return 1;
  return ['7', '8', '9'].includes(rank) ? 0 : -1;
}

describe('the count on the screen', () => {
  test('moves when a card lands and never before, at every pace, tapping and skipping included', () => {
    const wrong: string[] = [];
    let landed = 0;
    for (const pace of PACES) {
      const random = seededRandom(7);
      const stage = new StandIn(pace);
      let running = 0;
      let inShoe = 0;
      const byHand = (event: TableEvent) => {
        if (event.type === 'shuffled') {
          running = event.faceUp.reduce((sum, card) => sum + worth(card), 0);
          inShoe = event.cards;
        } else if ('card' in event) {
          running += worth(event.card);
          landed += 1;
        }
        const fromTheShoe = ['burned', 'card-dealt', 'dealer-dealt', 'dealer-dealt-face-down'];
        if (fromTheShoe.includes(event.type)) inShoe -= 1;
      };
      const check = (sitting: Sitting, when: string) => {
        const { aids, step } = sitting.view;
        const halves = Math.max(1, Math.round(inShoe / 26));
        const right =
          step === 'check'
            ? aids.running === null && aids.trueCount === null
            : aids.running === running && aids.trueCount === Math.floor((running * 2) / halves);
        if (!right) wrong.push(`${pace}, ${when}: ${aids.running} instead of ${running}`);
      };
      // One deck and five players, so that it's also shuffled in the middle of a round.
      const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 0.9 };
      // Listens first, so that this knows about a card before the sitting does.
      stage.listen({ shown: byHand });
      const sitting = new Sitting(options({ rules, others: 4, checks: EVERY_HAND }), stage);
      stage.listen({ started: (event) => check(sitting, `as ${event.type} starts`) });
      let hands = 0;
      stage.listen({ shown: (event) => (hands += event.type === 'round-over' ? 1 : 0) });
      for (let step = 0; hands < 60 && step < 200_000; step++) {
        const chance = random();
        if (chance < 0.002) stage.skip();
        else if (chance < 0.3) stage.playback.tap();
        else stage.playback.advance(chance * 400);
        check(sitting, 'between two moments');
        if (random() < 0.5) anything(sitting, random)?.();
        check(sitting, 'after a move');
      }
      expect(hands).toBe(60);
    }
    expect(wrong.slice(0, 5)).toEqual([]);
    expect(landed).toBeGreaterThan(4_000);
  });

  test('starts again from the cards on the table when the shoe runs out in the middle of a round', () => {
    const random = seededRandom(3);
    const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 1 };
    const stage = new StandIn();
    const sitting = new Sitting(options({ rules, others: 4 }), stage);
    const after: [number, number][] = [];
    stage.listen({
      shown: (event) => {
        if (event.type !== 'shuffled' || event.faceUp.length === 0) return;
        const onTheTable = event.faceUp.reduce((sum, card) => sum + worth(card), 0);
        after.push([sitting.view.aids.running!, onTheTable]);
      },
    });
    for (let step = 0; after.length < 10 && step < 20_000; step++) {
      stage.playback.advance(2_000);
      anything(sitting, random)?.();
    }
    expect(after.length).toBe(10);
    expect(after.map(([shown]) => shown)).toEqual(after.map(([, right]) => right));
  });
});

test('a replay after such a shuffle has the cards in the order they landed, not seat by seat', () => {
  const random = seededRandom(3);
  const rules = { ...HOT_SPRINGS, dealtBeforeShuffle: 1 };
  const stage = new StandIn();
  const always: CheckRules = { ...EVERY_HAND, trueCount: null };
  const sitting = new Sitting(options({ rules, others: 4, checks: always }), stage);
  const name = ({ rank, suit }: Card) => rank + suit;
  let round: string[] = [];
  let ranOut = false;
  const pairs: [string, string][] = [];
  stage.listen({
    shown: (event) => {
      if (event.type === 'round-started') [round, ranOut] = [[], false];
      if (event.type === 'shuffled' && event.faceUp.length > 0) ranOut = true;
      if ('card' in event) round.push(name(event.card));
    },
  });
  for (let step = 0; pairs.length < 10 && step < 20_000; step++) {
    stage.playback.advance(2_000);
    if (sitting.view.check && !sitting.view.check.verdict) {
      sitting.answer(20);
      const { again } = sitting.view.check.verdict!;
      if (ranOut)
        pairs.push([again!.steps.map(({ card }) => name(card)).join(' '), round.join(' ')]);
    }
    anything(sitting, random)?.();
  }
  expect(pairs.length).toBe(10);
  expect(pairs.map(([replayed]) => replayed)).toEqual(pairs.map(([, landed]) => landed));
});

test('nothing on the screen depends on a card that has not landed yet', () => {
  /** Plays the same moves with two shoes that are the same up to some card, for as long as they are. */
  const compare = (pace: Pace, seed: number): { problem: string | null; compared: number } => {
    const cards = shuffle(stackedShoe(2, []), seededRandom(seed));
    const same = 2 + (seed % 30);
    const other = [...cards.slice(0, same), ...cards.slice(same).reverse()];
    const tables = [cards, other].map((shoe) => {
      const stage = new StandIn(pace);
      const everything = aids(seed % 2 ? 'always' : 'on request');
      const chosen = options({
        others: seed % 5,
        aids: everything,
        shuffle: () => shoe,
        // The pit boss starts somewhere else each time, and now and then nobody's watching.
        heat: seed % 7 > 0,
        remembered: heatAt(STAGES[seed % STAGES.length]!),
      });
      const sitting = new Sitting(chosen, stage);
      const started: string[] = [];
      const landed: string[] = [];
      stage.listen({
        started: ({ type }) => started.push(type),
        shown: (event) => landed.push(JSON.stringify(event)),
      });
      return { sitting, stage, started, landed, random: seededRandom(seed) };
    });
    let compared = 0;
    for (let step = 0; step < 5_000; step++) {
      for (const { sitting, stage, random } of tables) {
        if (random() < 0.3) stage.playback.tap();
        else stage.playback.advance(120);
        if (random() < 0.4) anything(sitting, random)?.();
      }
      const [one, two] = tables.map(({ sitting, started, landed }) => ({
        view: JSON.stringify(sitting.view),
        // The players can see a card land, and they can see the dealer do something else next.
        seen: `${started.join()} ${landed.join()}`,
      }));
      if (one!.seen !== two!.seen) return { problem: null, compared };
      // Thrown out, both of them, before there was anything to tell them apart.
      if (tables[0]!.sitting.view.over) return { problem: null, compared };
      compared += 1;
      if (one!.view !== two!.view) {
        return { problem: `${pace}, seed ${seed}: ${one!.view} and ${two!.view}`, compared };
      }
    }
    return { problem: 'the two never came apart', compared };
  };
  const results = PACES.flatMap((pace) =>
    Array.from({ length: 60 }, (_, seed) => compare(pace, seed)),
  );
  expect(results.flatMap(({ problem }) => problem ?? []).slice(0, 3)).toEqual([]);
  expect(results.reduce((sum, { compared }) => sum + compared, 0)).toBeGreaterThan(5_000);
});

test('a sitting never gets stuck, in any town, with any number of players', () => {
  const stuck: string[] = [];
  for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
    for (const others of [0, 1, 2, 3, 4]) {
      const random = seededRandom(others);
      const stage = new StandIn();
      const { checks } = findLevel(others % 2 ? 6 : 9);
      const sitting = new Sitting(options({ rules, others, checks, cash: dollars(500) }), stage);
      const steps = new Set<View['step']>();
      let hands = 0;
      stage.listen({ shown: (event) => (hands += event.type === 'round-over' ? 1 : 0) });
      for (let step = 0; step < 6_000; step++) {
        stage.playback.advance(5_000);
        steps.add(sitting.view.step);
        const next = anything(sitting, random);
        if (next) next();
        else if (stage.playback.isIdle) stuck.push(`${rules.decks} decks, ${others} others`);
      }
      expect(hands).toBeGreaterThan(300);
      for (const step of ['bet', 'play', 'insurance', 'check', 'broke'] as const) {
        expect([others, step, steps.has(step)]).toEqual([others, step, true]);
      }
    }
  }
  expect(stuck.slice(0, 5)).toEqual([]);
});

describe('what the player can do', () => {
  test('waits until everything has landed, and then says what the rules allow', () => {
    const { sitting, stage, settle } = dealt('10 9 7 10 5');
    sitting.addChip(dollars(25));
    sitting.deal();
    // The last card is still in the air.
    while (stage.playback.moving?.event.type !== 'dealer-dealt-face-down') {
      stage.playback.advance(50);
    }
    expect(sitting.view).toMatchObject({ step: 'watch', plays: null, insurance: null });
    sitting.play('hit');
    expect(sitting.view.step).toBe('watch');
    expect(settle()).toMatchObject({
      step: 'play',
      plays: { hit: null, stand: null, double: 'only-on-10-or-11', split: 'not-a-pair' },
    });
    // What the rules don't allow does nothing.
    sitting.play('split');
    expect(sitting.view.step).toBe('play');
  });

  test('covers a whole round: splitting, doubling, hitting and standing', () => {
    // Las Vegas lets a split hand be doubled. 8-8 against a 6, then 3, then a 10 on the double.
    const { sitting, events, settle, bet } = dealt('8 6 8 10 3 10 2 5 7', { rules: LAS_VEGAS });
    expect(bet().plays).toEqual({ hit: null, stand: null, double: null, split: null });
    sitting.play('split');
    settle();
    sitting.play('double');
    settle();
    sitting.play('hit');
    settle();
    sitting.play('stand');
    expect(settle().step).toBe('bet');
    const results = events.flatMap((event) =>
      event.type === 'settled' ? [[event.hand, event.result, event.net / 100]] : [],
    );
    // 8 3 10 is 21 and 8 2 5 is 15. The dealer has 6 10 and draws a 7.
    expect(results).toEqual([
      [0, 'win', 50],
      [1, 'win', 25],
    ]);
    expect(sitting.view).toMatchObject({ cash: dollars(2_075), lastBet: dollars(25) });
  });

  test('includes insurance, which is only there against an ace and when it can be paid', () => {
    const rich = dealt('10 A 9 7');
    expect(rich.bet()).toMatchObject({
      step: 'insurance',
      plays: null,
      insurance: { cost: 1_250, whyNot: null },
    });
    rich.sitting.insure(true);
    expect(rich.settle()).toMatchObject({ step: 'play', cash: dollars(2_000 - 25 - 12.5) });

    const poor = dealt('10 A 9 7', { cash: dollars(25) });
    expect(poor.bet().insurance?.whyNot).toBe('not-enough-cash');
    poor.sitting.insure(true);
    expect(poor.sitting.view.step).toBe('insurance');
    poor.sitting.insure(false);
    expect(poor.settle().step).toBe('play');
  });
});

describe('a bet', () => {
  test('grows chip by chip from the smallest one, and can be taken back or made again', () => {
    const { sitting, bet, settle } = dealt('10 10 10 8 9 9', { smallestBet: dollars(50) });
    const now = () => sitting.view.bet / 100;
    sitting.addChip(dollars(25));
    expect(now()).toBe(50);
    sitting.addChip(dollars(25));
    sitting.addChip(dollars(100));
    expect(now()).toBe(175);
    sitting.clearBet();
    expect(now()).toBe(0);
    // Without a bet, nothing is dealt.
    sitting.deal();
    expect(sitting.view.step).toBe('bet');
    sitting.addChip(dollars(25));
    expect(bet(100).step).toBe('play');
    sitting.play('stand');
    settle();
    expect([now(), sitting.view.lastBet / 100]).toEqual([0, 150]);
    sitting.betTheSame();
    expect(now()).toBe(150);
  });

  test('can be everything the player has, even when no chips make that exactly', () => {
    const { sitting } = dealt('', { cash: dollars(37.5) });
    sitting.addChip(dollars(25));
    sitting.addChip(dollars(25));
    // Bets are whole dollars.
    expect(sitting.view).toMatchObject({ bet: dollars(37), most: dollars(37) });
  });

  test('is on the table at once, however quickly the chips come', () => {
    const { sitting, events } = dealt('');
    const landed = () =>
      events.flatMap((event) => (event.type === 'bet-placed' ? [event.bet / 100] : []));
    for (let chip = 0; chip < 4; chip++) sitting.addChip(dollars(100));
    // Each new chip lands the one before it, and dealing lands the last.
    expect(landed()).toEqual([100, 200, 300]);
    sitting.deal();
    expect(landed()).toEqual([100, 200, 300, 400]);
  });

  test('that loses the last chip leads to more chips, and then on with the game', () => {
    const { sitting, settle, bet } = dealt('10 10 6 10 10 10 10', { cash: dollars(25) });
    bet();
    sitting.play('hit');
    expect(settle()).toMatchObject({ step: 'broke', cash: 0 });
    sitting.addChip(dollars(25));
    expect(sitting.view.step).toBe('broke');
    sitting.buyIn();
    expect(sitting.view).toMatchObject({ step: 'bet', cash: dollars(25), most: dollars(25) });
    // Whoever can't see the table heard that there are none left, and now hears that there are.
    expect(sitting.view.says.words).toMatch(/^Place your bet\./);
  });
});

describe('what goes on the report card', () => {
  test('is graded by the cards and the count from before the move', () => {
    // 16 against a 10 with a count of 0 stands. After the hit it would be another hand.
    const { sitting, notes, bet, settle } = dealt('10 10 6 7 3 5');
    bet();
    sitting.play('hit');
    settle();
    sitting.play('stand');
    settle();
    const [first, second, third] = notes;
    expect(notes.map(({ type }) => type)).toEqual(['bet', 'play', 'play']);
    expect(first).toMatchObject({ grade: { right: true, answer: dollars(25) } });
    expect(second).toMatchObject({
      grade: { answer: 'hit', right: true, countPlay: { total: 16 } },
    });
    expect((second as Extract<Note, { type: 'play' }>).grade.cards.map(({ rank }) => rank)).toEqual(
      ['10', '6'],
    );
    expect(third).toMatchObject({ grade: { answer: 'stand', right: true } });
  });

  test('has a wrong bet, a wrong play and wrong insurance as wrong', () => {
    const { sitting, notes, bet, settle } = dealt('10 A 9 7');
    bet(100);
    sitting.insure(true);
    settle();
    sitting.play('hit');
    expect(notes.map((note) => [note.type, 'grade' in note && note.grade.right])).toEqual([
      ['bet', false],
      ['insurance', false],
      ['play', false],
    ]);
  });

  test('goes by the chart alone before the count has been taught', () => {
    // The low cards of the first hand make the count high enough to stand on 12 against a 2.
    const low = '5 6 4 6 2 3 3';
    const play = (playsBy: SittingOptions['playsBy']) => {
      const table = dealt(`${low} 10 2 2 7`, { playsBy });
      table.bet();
      table.sitting.play('hit');
      table.settle();
      table.sitting.play('stand');
      table.settle();
      table.bet();
      const advice = table.sitting.view.aids.play;
      table.sitting.play('hit');
      const { grade } = table.notes.at(-1) as Extract<Note, { type: 'play' }>;
      return { advice: advice === 'by the chart' ? advice : advice?.best, right: grade.right };
    };
    expect(play('chart')).toEqual({ advice: 'hit', right: true });
    expect(play('chart and count')).toEqual({ advice: 'stand', right: false });
    expect(play('count-based plays')).toEqual({ advice: 'stand', right: false });
  });
});

test('a bet is judged by whole decks or by half decks, whichever the level goes by', () => {
  // Three hands that come to 0, one to −1 and one to +3. That's a count of 2 with 82 cards left.
  // Read as one deck it's a true count of 2, which is worth raising for. As one and a half it isn't.
  const shoe = `${'9 8 8 9 '.repeat(3)} 7 10 7 7 5 6 6 5 10`;
  const raised = (level: number, chips: number) => {
    const { sitting, notes, bet, settle } = dealt(shoe, { judging: findLevel(level).judging });
    for (let hand = 0; hand < 5; hand++) {
      bet();
      sitting.play('stand');
      settle();
    }
    expect(sitting.view.aids.running).toBe(2);
    for (let chip = 0; chip < chips; chip++) sitting.addChip(dollars(25));
    sitting.deal();
    const { grade } = notes.at(-1) as Extract<Note, { type: 'bet' }>;
    return [grade.answer / 100, grade.right];
  };
  expect([raised(6, 2), raised(6, 1)]).toEqual([
    [50, true],
    [25, true],
  ]);
  expect([raised(8, 2), raised(8, 1)]).toEqual([
    [50, false],
    [25, true],
  ]);
});

describe('an aid', () => {
  test('on request is there from the moment it is asked for until the next move, and is noted once', () => {
    const { sitting, notes, bet } = dealt('10 10 2 7 3 5 9', { aids: aids('on request') });
    expect(sitting.view.canAskFor).toEqual([
      'card values',
      'running count',
      'true count',
      'bet advice',
    ]);
    bet();
    expect(sitting.view.canAskFor).toContain('play advice');
    expect(sitting.view.canAskFor).not.toContain('bet advice');
    const nothing = { cardValues: false, running: null, trueCount: null, bet: null, play: null };
    expect(sitting.view.aids).toMatchObject(nothing);
    for (const aid of [...sitting.view.canAskFor, 'running count'] as const) sitting.askFor(aid);
    // 10, 10, 2 so far: the face-down 7 isn't counted, and wouldn't matter.
    expect(sitting.view.aids).toMatchObject({
      cardValues: true,
      running: -1,
      trueCount: -1,
      play: { best: 'hit' },
    });
    const asked = notes.filter(({ type }) => type === 'aid-asked-for');
    expect(asked.map((note) => 'aid' in note && note.aid)).toEqual([
      'card values',
      'running count',
      'true count',
      'play advice',
    ]);
    sitting.play('hit');
    expect(sitting.view.aids).toMatchObject(nothing);
  });

  test('can be switched at the table, each on its own', () => {
    const { sitting, bet } = dealt('10 10 2 7 3 5 9', { aids: aids('gone') });
    bet();
    expect([sitting.view.aids.running, sitting.view.canAskFor]).toEqual([null, []]);
    sitting.setAids(aids('gone', { 'running count': 'always' }));
    expect(sitting.view.aids).toMatchObject({ running: -1, trueCount: null, cardValues: false });
    sitting.setAids(aids('gone', { 'true count': 'on request' }));
    expect(sitting.view.aids.running).toBeNull();
    expect(sitting.view.canAskFor).toEqual(['true count']);
  });

  test('are remembered until the next hand, for whoever counts what had help', () => {
    const seen: [what: string, aids: readonly string[]][] = [];
    const { sitting, bet, settle } = dealt('10 10 2 7 3 5 9 4 4', {
      aids: aids('gone', { 'running count': 'always', 'play advice': 'on request' }),
      onNote: ({ type }, aids) => seen.push([type, aids]),
    });
    bet();
    sitting.askFor('play advice');
    sitting.play('hit');
    settle();
    // Switching it off right before an answer doesn't mean that it wasn't there.
    sitting.setAids(aids('gone', { 'card values': 'always' }));
    expect(sitting.view.aids.running).toBeNull();
    sitting.play('stand');
    settle();
    bet();
    const running = 'running count';
    expect(seen).toEqual([
      ['bet', [running]],
      ['aid-asked-for', [running, 'play advice']],
      ['play', [running, 'play advice']],
      ['play', ['card values', running, 'play advice']],
      ['bet', ['card values']],
    ]);
  });

  test('says what to bet by the bet table', () => {
    // Seven low cards and nothing else. 96 cards are left, which is two decks, so 7 becomes 3.
    const { sitting, bet, settle } = dealt('5 6 4 6 2 3 3');
    expect(sitting.view.aids.bet).toBe(dollars(25));
    bet();
    sitting.play('hit');
    settle();
    sitting.play('stand');
    settle();
    expect(sitting.view.aids).toMatchObject({ running: 7, trueCount: 3, bet: dollars(100) });
  });

  test('says when insurance is worth it, by the count of every card so far', () => {
    // Nothing but low cards in the first hand: the player draws to 18, and so does the dealer.
    const low = '2 3 2 4 2 2 3 3 4 5 6';
    const { sitting, notes, bet, settle } = dealt(`${low} 10 A 9 7`);
    bet();
    for (let card = 0; card < 5; card++) {
      sitting.play('hit');
      settle();
    }
    sitting.play('stand');
    expect(settle().aids.running).toBe(11);
    // 11 less the ten and the ace is 9, and with a deck and a half left that's a true count of 6.
    expect(bet()).toMatchObject({
      step: 'insurance',
      aids: { trueCount: 6, insurance: { best: true, eitherIsRight: false } },
    });
    expect(sitting.view.says.words).toContain('Advice: insure.');
    sitting.insure(true);
    expect(notes.at(-1)).toMatchObject({ type: 'insurance', grade: { right: true } });
    // In a new shoe it never is.
    const { aids } = dealt('10 A 9 7').bet();
    expect(aids.insurance).toEqual({ best: false, eitherIsRight: false });
  });

  test('for plays keeps quiet about ordinary hands while only the count-based ones are taught', () => {
    const { sitting, bet } = dealt('10 10 7 7', { playsBy: 'count-based plays' });
    bet();
    expect(sitting.view.aids.play).toBe('by the chart');
  });
});

describe('a count check', () => {
  const played = (change: Partial<SittingOptions> = {}) => {
    const table = dealt('10 10 9 7 5 5 10 10', { checks: EVERY_HAND, ...change });
    table.bet();
    table.sitting.play('stand');
    return table;
  };

  test('opens once the hand has been cleared away, and hides everything that knows the count', () => {
    const { sitting, stage, settle } = played();
    while (stage.playback.moving?.event.type !== 'round-over') stage.playback.advance(50);
    // The last cards are on their way to the tray.
    expect(sitting.view).toMatchObject({ step: 'watch', check: null, aids: { running: -2 } });
    expect(settle()).toMatchObject({
      step: 'check',
      check: { question: 'running count', verdict: null },
      aids: {
        cardValues: false,
        running: null,
        trueCount: null,
        bet: null,
        play: null,
        insurance: null,
      },
      canAskFor: [],
      bet: 0,
    });
    // Nothing that was said is still there either.
    expect(sitting.view.says.words).toBe('');
    expect(JSON.stringify(sitting.view.check)).not.toContain('"running":');
  });

  test('leaves nothing behind for a screen reader either, however late the count was asked for', () => {
    // At the slowest pace the player can ask while the cards are waiting to be cleared away.
    const stage = new StandIn('tap');
    const shoe = stackedShoe(2, ranksIn('9 10 10 9 7'));
    const sitting = new Sitting(
      options({ checks: EVERY_HAND, aids: aids('on request'), shuffle: () => shoe }),
      stage,
    );
    let settled = false;
    stage.listen({ shown: ({ type }) => (settled ||= type === 'settled') });
    const next = () => {
      stage.playback.advance(5_000);
      stage.playback.tap();
      stage.playback.advance(5_000);
    };
    sitting.addChip(dollars(25));
    sitting.deal();
    while (sitting.view.step !== 'play') next();
    sitting.play('stand');
    for (let taps = 0; taps < 9 && !settled; taps++) next();
    sitting.askFor('running count');
    expect(sitting.view.says.words).toContain('Running count −2.');
    next();
    expect(sitting.view.step).toBe('check');
    expect(sitting.view.says.words).toBe('');
  });

  test('that was right goes on to the next hand, and is noted', () => {
    const { sitting, notes, settle } = played();
    settle();
    sitting.carryOn();
    expect(sitting.view.step).toBe('check');
    sitting.answer(-2);
    expect(sitting.view.check!.verdict).toMatchObject({ grade: { right: true }, again: null });
    // The first answer is the one that counts.
    sitting.answer(5);
    expect(notes.filter(({ type }) => type === 'count-check')).toEqual([
      {
        type: 'count-check',
        question: 'running count',
        grade: { right: true, answer: -2, best: -2 },
        rightAnswers: [-2],
        extra: false,
        aided: 'always there',
      },
    ]);
    sitting.carryOn();
    expect(sitting.view).toMatchObject({ step: 'bet', check: null, aids: { running: -2 } });
  });

  test('that was wrong brings back the cards of that hand, in the order they were shown', () => {
    const { sitting, events, settle } = played();
    settle();
    sitting.answer(0);
    const { again } = sitting.view.check!.verdict!;
    const shown = events.flatMap((event) => ('card' in event ? [event.card] : []));
    expect(again!.steps.map(({ card }) => card)).toEqual(shown);
    expect(again!.steps.map(({ card, running }) => [card.rank, running])).toEqual([
      ['10', -1],
      ['10', -2],
      ['9', -2],
      ['7', -2],
    ]);
  });

  test('takes away what was asked for before it, so that it is not there again afterward', () => {
    const { sitting, stage, settle } = played({ aids: aids('on request') });
    stage.playback.advance(500);
    sitting.askFor('running count');
    expect(sitting.view.aids.running).not.toBeNull();
    settle();
    expect(sitting.view).toMatchObject({ step: 'check', aids: { running: null } });
    sitting.answer(-2);
    sitting.carryOn();
    expect(sitting.view.aids.running).toBeNull();
  });

  test('comes before the shuffle that is due, and is about the shoe that is nearly gone', () => {
    // The cut card is out after the first hand.
    const rules = { ...RENO, dealtBeforeShuffle: 0.02 };
    const { sitting, events, settle } = played({ rules, checks: { ...EVERY_HAND, every: 99 } });
    settle();
    expect(events.at(-1)!.type).toBe('round-over');
    expect(sitting.view.check).toMatchObject({ question: 'running count' });
    sitting.answer(-2);
    expect(sitting.view.check!.verdict!.grade.right).toBe(true);
    sitting.carryOn();
    settle();
    expect(events.map(({ type }) => type)).toContain('shuffled');
    expect(sitting.view).toMatchObject({ step: 'bet', aids: { running: 0 } });
  });

  test('can be turned off and on again, without forgetting what was settled', () => {
    const { sitting, settle, bet } = played();
    settle();
    sitting.answer(-2);
    sitting.carryOn();
    sitting.setChecks(null);
    bet();
    sitting.play('stand');
    expect(settle().step).toBe('bet');
    sitting.setChecks(EVERY_HAND);
    bet();
    sitting.play('stand');
    settle();
    sitting.answer(20);
    // From the first check on: two hands' worth, and not the four cards before it.
    const { again } = sitting.view.check!.verdict!;
    expect(again).toMatchObject({ from: -2 });
    expect(again!.steps.slice(0, 2).map(({ card }) => card.rank)).toEqual(['5', '5']);
  });
});

test('every aid on the screen is said too when there is something to decide, and no other is', () => {
  const says = (table: ReturnType<typeof dealt>) => table.sitting.view.says.words;
  const table = dealt('10 A 9 7');
  expect(says(table)).toBe(
    'The dealer shuffles. The count starts again. Place your bet. ' +
      'Running count 0. True count 0. Advice: bet $25.',
  );
  table.bet();
  expect(says(table)).toContain(
    'You have 19. Insurance? Running count −2. True count −1. Advice: no insurance.',
  );
  table.sitting.insure(false);
  table.settle();
  expect(says(table)).toBe(
    'You have 19. Your turn. Running count −2. True count −1. Advice: stand.',
  );

  // Both plays where both are right, and nothing but the chart where that's all there is to it.
  const either = dealt('6 2 6 7');
  either.bet();
  expect(says(either)).toContain('Advice: hit or split.');
  const ordinary = dealt('10 10 9 7', { playsBy: 'count-based plays' });
  ordinary.bet();
  expect(says(ordinary)).toContain('Advice: go by the chart.');

  const alone = dealt('10 10 6 10 K', { aids: aids('on request'), cash: dollars(25) });
  expect(says(alone)).toMatch(/Place your bet\.$/);
  alone.bet();
  expect(says(alone)).toMatch(/You have 16\. Your turn\.$/);
  alone.sitting.play('hit');
  alone.settle();
  expect(says(alone)).toBe('You are out of chips.');
});

test('at the slowest pace every card is said by itself, while the table waits for the next tap', () => {
  const stage = new StandIn('tap');
  const shoe = stackedShoe(2, ranksIn('9 10 6 9 7'));
  const sitting = new Sitting(options({ shuffle: () => shoe }), stage);
  sitting.addChip(dollars(25));
  sitting.deal();
  const heard: string[] = [];
  for (let taps = 0; taps < 4; taps++) {
    for (let frame = 0; frame < 100; frame++) stage.playback.advance(16);
    heard.push(sitting.view.says.words);
    stage.playback.tap();
  }
  expect(heard).toEqual(['Bet: $25.', 'You: 10.', 'Dealer: 6.', 'You: 9.']);
});

test('how a hand came out is said at every pace, before anything else comes', () => {
  for (const pace of PACES) {
    const stage = new StandIn(pace);
    const shoe = stackedShoe(2, ranksIn('9 10 10 9 7'));
    const sitting = new Sitting(options({ shuffle: () => shoe }), stage);
    const heard: string[] = [];
    // The page only gets to show what's there between two frames.
    const frame = () => {
      stage.playback.advance(16);
      const { words } = sitting.view.says;
      if (words !== heard.at(-1)) heard.push(words);
    };
    sitting.addChip(dollars(25));
    sitting.deal();
    for (let frames = 0; frames < 3_000; frames++) {
      if (frames % 60 === 59) stage.playback.tap();
      frame();
      if (sitting.view.step === 'play') sitting.play('stand');
    }
    const [result, next] = heard.slice(-2);
    expect([pace, result, next]).toEqual([
      pace,
      expect.stringContaining('You win $25, 19 against 17.'),
      expect.stringMatching(/^Place your bet\./),
    ]);
  }
});

describe('the other players', () => {
  test('get more chips before they run out, however badly the evening goes for them', () => {
    const how = options({ others: 4, checks: null, rules: LAS_VEGAS });
    const saved = structuredClone(new Sitting(how, new StandIn()).saved);
    // Each of them has one smallest bet left, on top of what's on the table.
    for (const [seat, other] of saved.table.seats.entries()) {
      if (other && seat !== 2) other.cash = dollars(25);
    }
    const stage = new StandIn();
    const sitting = new Sitting({ ...how, saved }, stage);
    for (let hand = 0; hand < 3; hand++) {
      sitting.addChip(dollars(25));
      sitting.deal();
      for (let moves = 0; moves < 9 && sitting.view.step !== 'bet'; moves++) {
        stage.playback.advance(60_000);
        if (sitting.view.step === 'insurance') sitting.insure(false);
        if (sitting.view.step === 'play') sitting.play('stand');
      }
      const others = sitting.saved.table.seats.filter((_, seat) => seat !== 2);
      expect(others.map((other) => other!.hands.length)).toEqual([1, 1, 1, 1]);
      expect(others.every((other) => other!.cash >= dollars(25) * 30)).toBe(true);
    }
  });

  test('sit beside the player first, bet, and play the chart', () => {
    const { bet, events } = dealt('10 9 7 10 6 5 9 10 10', { others: 2, aids: aids('always') });
    bet();
    const bets = events.flatMap((event) =>
      event.type === 'bet-placed' ? [[event.seat, event.bet / 100]] : [],
    );
    expect(bets).toEqual([
      [1, 25],
      [3, 50],
      [2, 25],
    ]);
    // Seat 1 has 10 and 6 against a 10, so it hits and gets a 10.
    const plays = events.flatMap((event) =>
      event.type === 'played' ? [[event.seat, event.play]] : [],
    );
    expect(plays).toEqual([[1, 'hit']]);
  });

  test('never take insurance, whatever the player beside them does', () => {
    const { sitting, events, settle, bet } = dealt('10 9 7 A 6 5 9 7', { others: 2 });
    expect(bet().step).toBe('insurance');
    sitting.insure(true);
    settle();
    const answers = events.flatMap((event) =>
      event.type === 'insurance-answered' ? [[event.seat, event.insurance / 100]] : [],
    );
    expect(answers).toEqual([
      [1, 0],
      [2, 12.5],
      [3, 0],
    ]);
  });
});

test('a new choice for the count checks starts from the next hand, however long the last one had to go', () => {
  // It was going to be a long time.
  const { sitting, bet, settle } = dealt('10 10 9 7', { checks: { ...EVERY_HAND, every: 9 } });
  sitting.setChecks(EVERY_HAND);
  bet();
  sitting.play('stand');
  expect(settle().step).toBe('check');
});

test('a button that’s pressed twice, or when it isn’t its turn, changes nothing', () => {
  const { sitting, notes, settle } = dealt('', {
    checks: EVERY_HAND,
    heat: true,
    others: 1,
    cash: dollars(200),
    shuffle: (cards) => shuffle(cards, seededRandom(7)),
  });
  const steps = new Set<string>();
  const now = () => JSON.stringify([sitting.saved, sitting.view, notes]);
  for (let move = 0; move < 400; move++) {
    const { step, bet, lastBet, check } = sitting.view;
    steps.add(step);
    const before = now();
    if (step !== 'bet') {
      sitting.addChip(dollars(25));
      sitting.betTheSame();
      sitting.clearBet();
      for (const lever of LEVERS) sitting.pull(lever);
    }
    if (step !== 'bet' || bet === 0) sitting.deal();
    if (lastBet === 0) sitting.betTheSame();
    if (step !== 'insurance') sitting.insure(false);
    if (step !== 'play') for (const play of ['hit', 'stand'] as const) sitting.play(play);
    if (!check || check.verdict) sitting.answer(0);
    if (!check?.verdict) sitting.carryOn();
    if (step !== 'broke') sitting.buyIn();
    expect([step, now()]).toEqual([step, before]);
    anything(sitting, seededRandom(move))?.();
    // Every other time they press while the cards are still coming.
    if (move % 2) settle();
  }
  expect([...steps].toSorted()).toEqual(['bet', 'broke', 'check', 'insurance', 'play', 'watch']);
});
