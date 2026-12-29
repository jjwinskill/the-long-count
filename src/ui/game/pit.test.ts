import { describe, expect, test } from 'vitest';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { seededRandom, shuffle, type RandomSource } from '../../engine/shuffle.ts';
import { ranksIn, stackedShoe } from '../../engine/testing/stacked.ts';
import { heatAt, LEVERS, newHeat, STAGES, type Heat } from '../../heat/heat.ts';
import type { Note } from '../../progress/note.ts';
import { BOSS_NAMES, BOSSES, CHATTER, shuffleText, THROWN_OUT_WORDS } from './pit-words.ts';
import { PLAYER, Sitting, type SittingOptions, type View } from './sitting.ts';
import { StandIn } from './stand-in.ts';
import { SHOES, visitWith, type ShoeName, type Visit } from './testing/same-but-for-the-count.ts';
import { anything, dealt, EVERY_HAND, options } from './testing/sit-down.ts';

/** Seven hands. Two decks only have eight cards of each rank, so the tens take turns. */
function hands(one: string, times = 7): string {
  let tens = 0;
  return Array.from({ length: times }, () =>
    one.replace(/T/g, () => ['10', 'J', 'Q', 'K'][tens++ % 4]!),
  ).join(' ');
}
/** A player alone with 19 against 17, who wins by standing. */
const WINS = hands('T T 9 7');
/** The same, with somebody beside them who has 20. */
const WINS_OF_TWO = hands('T T T T 9 7');

const watched = (stage: (typeof STAGES)[number], change: Partial<SittingOptions> = {}) => ({
  heat: true,
  remembered: heatAt(stage),
  ...change,
});

/** Bets this many smallest bets, stands, and lets everything land. */
function play(table: ReturnType<typeof dealt>, bets: number): View {
  for (let chip = 0; chip < bets; chip++) table.sitting.addChip(dollars(25));
  table.sitting.deal();
  table.settle();
  table.sitting.play('stand');
  return table.settle();
}

/** Asks for the running count after every hand, and for nothing else. */
const EVERY_COUNT = { ...EVERY_HAND, trueCount: null };

const stageOf = (view: View) => view.heat?.stage;
const placeOf = (view: View) => STAGES.indexOf(view.heat!.stage);

describe('grades', () => {
  /** The same shoes and the same moves, with a pit boss and without. It never looks at them. */
  const playBoth = (seed: number, change: Partial<SittingOptions>) =>
    [true, false].map((heat) => {
      const cards = seededRandom(seed);
      const moves = seededRandom(seed + 1);
      const stage = new StandIn();
      const notes: Note[] = [];
      let early = false;
      stage.listen({ shown: ({ type }) => (early ||= type === 'shuffle-called') });
      const sitting = new Sitting(
        options({
          others: 2,
          checks: EVERY_HAND,
          shuffle: (all) => shuffle(all, cards),
          onNote: (note) => notes.push(note),
          ...change,
          heat,
          remembered: heatAt(STAGES[seed % STAGES.length]!),
        }),
        stage,
      );
      const seen = new Set<string>();
      for (let step = 0; step < 400 && !early && sitting.view.step !== 'over'; step++) {
        stage.playback.advance(60_000);
        seen.add(sitting.view.heat?.stage ?? 'nobody');
        // The one lever that costs neither chips nor a hand. Without a pit boss it does nothing.
        if (seed % 4 === 1) sitting.pull('drink');
        nextMove(sitting, moves)?.();
      }
      return { notes, seen, sitting };
    });
  /** Bets anything from the smallest to ten times that, and takes no notice of the pit. */
  const nextMove = (sitting: Sitting, random: RandomSource): (() => void) | null => {
    const { step, bet } = sitting.view;
    if (step !== 'bet' || bet > 0)
      return step === 'bet' ? () => sitting.deal() : anything(sitting, random);
    const chips = 1 + Math.floor(random() * 10);
    return () => {
      for (let chip = 0; chip < chips; chip++) sitting.addChip(dollars(25));
    };
  };

  test('are the same with a pit boss and without, for the same shoe and the same moves', () => {
    const seen = new Set<string>();
    let compared = 0;
    let thrownOut = 0;
    for (let seed = 0; seed < 60; seed++) {
      // With a shuffle after every hand an early one changes nothing, so the whole visit compares.
      const rules = seed % 2 ? { ...RENO, dealtBeforeShuffle: 0.02 } : LAS_VEGAS;
      const [withHeat, without] = playBoth(seed, { rules });
      const { length } = withHeat!.notes;
      expect(without!.notes.slice(0, length)).toEqual(withHeat!.notes);
      compared += length;
      for (const stage of withHeat!.seen) seen.add(stage);
      if (withHeat!.sitting.view.over) thrownOut += 1;
    }
    expect([...seen].filter((stage) => stage !== 'nobody').toSorted()).toEqual(
      [...STAGES].toSorted(),
    );
    expect(thrownOut).toBeGreaterThan(15);
    expect(compared).toBeGreaterThan(1_000);
  });
});

describe('the pit boss', () => {
  test('goes by the bets and never by the count, and neither does anything that is said', () => {
    const all: Visit[] = [];
    for (let seed = 0; seed < 25; seed++) {
      const from = STAGES[seed % STAGES.length]!;
      const [climbing, ...others] = (Object.keys(SHOES) as ShoeName[]).map((shoe) =>
        visitWith(shoe, seed, from),
      );
      for (const other of others) {
        const at = climbing!.seen.findIndex((moment, index) => moment !== other.seen[index]);
        expect([seed, climbing!.seen[at]]).toEqual([seed, at < 0 ? undefined : other.seen[at]]);
        expect(other.seen).toHaveLength(climbing!.seen.length);
      }
      all.push(climbing!, ...others);
    }
    // The bets jumped and the stranger talked at counts far above 0, far below it, and between.
    for (const what of ['jumped', 'talked'] as const) {
      const counts = all.flatMap((visit) => visit[what]);
      const around = [-40, -20, -10, 0, 10, 20, 40].map((count) =>
        counts.some((one) => Math.abs(one - count) < 5),
      );
      expect([what, ...around]).toEqual([what, true, true, true, true, true, true, true]);
    }
    expect(new Set(all.flatMap(({ stages }) => [...stages]))).toEqual(new Set([...STAGES, 'out']));
    expect(all.filter(({ earlyShuffles }) => earlyShuffles > 0).length).toBeGreaterThan(15);
  });

  test('looks over the moment a bet jumps, and says why', () => {
    const table = dealt(WINS, watched('elsewhere'));
    play(table, 1);
    expect(table.sitting.view.heat).toMatchObject({
      stage: 'elsewhere',
      words: 'Gus is watching another table.',
    });
    for (let chip = 0; chip < 4; chip++) table.sitting.addChip(dollars(25));
    // Putting chips down isn't betting yet: they can still be taken back.
    expect(stageOf(table.sitting.view)).toBe('elsewhere');
    table.sitting.deal();
    expect(table.sitting.view.heat).toMatchObject({
      stage: 'glancing',
      words: 'That was a big jump. Gus looks over.',
    });
    // It's said once, along with the hand.
    table.settle();
    expect(table.sitting.view.says.words).toContain('That was a big jump. Gus looks over.');
    table.sitting.play('stand');
    table.settle();
    expect(table.sitting.view.says.words).not.toContain('Gus');
    expect(table.sitting.view.heat!.words).toBe('Gus keeps looking over.');
  });

  test('notices what the player wins at this table, and not what they brought', () => {
    const visit = (hand: string, cash: number) => {
      const change = {
        ...watched('elsewhere'),
        rules: { ...RENO, dealtBeforeShuffle: 0.02 },
        cash,
      };
      const table = dealt(hand, change);
      const lucky: string[] = [];
      for (let round = 0; round < 32; round++) {
        const { words } = play(table, 2).heat!;
        if (words.includes('lucky')) lucky.push(words);
      }
      return [stageOf(table.sitting.view), ...lucky];
    };
    // It goes on for hands and hands, and is only worth a word when it brings somebody closer.
    expect(visit('10 10 9 7', dollars(2_000))).toEqual([
      'closer',
      'You’ve been lucky a while. Gus looks over.',
      'You’ve been lucky a while. Gus is walking this way.',
    ]);
    expect(visit('10 10 7 9', dollars(900_000))).toEqual(['elsewhere']);
  });

  test('never takes somebody else’s winning for the player’s', () => {
    // Four others with 20 against 19, and a push for the player, over and over.
    const table = dealt('T T T T T T T T 9 T T 9'.replaceAll('T', '10'), {
      ...watched('elsewhere'),
      rules: { ...RENO, decks: 4, dealtBeforeShuffle: 0.02 },
      others: 4,
    });
    const won = new Map<number, number>();
    table.stage.listen({
      shown: (event) => {
        if (event.type !== 'settled') return;
        won.set(event.seat, (won.get(event.seat) ?? 0) + event.net);
      },
    });
    for (let round = 0; round < 30; round++) play(table, 1);
    expect(won.get(PLAYER)).toBe(0);
    for (const seat of [0, 1, 3, 4]) expect(won.get(seat)).toBeGreaterThanOrEqual(dollars(25 * 30));
    expect(table.sitting.view.heat).toMatchObject({
      stage: 'elsewhere',
      words: 'Gus is watching another table.',
    });
  });

  test('counts insurance as winning or losing, because it is', () => {
    /** Loses 30 bets to a blackjack with insurance that pays for it, then wins this many. */
    const after = (ahead: number) => {
      let shoes = 0;
      const shoe = ['10 A 9 10', '10 10 9 7'];
      const { sitting, settle } = dealt('', {
        ...watched('elsewhere'),
        rules: { ...RENO, dealtBeforeShuffle: 0.02 },
        cash: dollars(10_000),
        shuffle: () => stackedShoe(2, ranksIn(`9 ${shoe[shoes++] ?? '10 10 9 9'}`)),
      });
      const said: string[] = [];
      for (let hand = 0; hand < 20; hand++) {
        const bets = [30, ahead][hand] ?? 1;
        for (let bet = 0; bet < bets; bet++) sitting.addChip(dollars(25));
        sitting.deal();
        settle();
        sitting.insure(true);
        settle();
        sitting.play('stand');
        said.push(settle().heat!.words);
      }
      return said.some((words) => words.includes('lucky'));
    };
    expect([14, 15].map(after)).toEqual([false, true]);
  });

  test('says what each bet looks like, and nothing about an ordinary one', () => {
    const table = dealt(WINS, watched('elsewhere'));
    expect(table.sitting.view.says.words).not.toContain('Gus');
    const said = [1, 2, 8, 1, 4].map((bets) => {
      for (let chip = 0; chip < bets; chip++) table.sitting.addChip(dollars(25));
      table.sitting.deal();
      const { words } = table.sitting.view.heat!;
      table.settle();
      table.sitting.play('stand');
      table.settle();
      return words;
    });
    expect(said).toEqual([
      'Gus is watching another table.',
      'Gus is watching another table.',
      'That was a big jump. Gus looks over.',
      'Gus keeps looking over.',
      'Another big jump. Gus looks over.',
    ]);
  });

  test('is heard to go away, too, when nothing else has happened', () => {
    const table = dealt(WINS, { heat: true, remembered: { ...heatAt('closer'), suspicion: 41 } });
    const { heat, says } = play(table, 1);
    expect(heat).toMatchObject({ stage: 'glancing', words: 'Gus walks off, still looking.' });
    expect(says.words).toContain('Gus walks off, still looking.');
  });

  test('is the one who works in this town, in everything that is said until the end', () => {
    for (const boss of BOSSES) {
      const table = dealt(WINS, {
        ...watched('at the table'),
        boss,
        rules: { ...RENO, dealtBeforeShuffle: 0.3 },
      });
      const said: string[] = [];
      for (let hand = 0; hand < 30 && !table.sitting.view.over; hand++) {
        // Quietly at first, until the shoe has been shuffled early.
        play(table, hand > 4 && hand % 2 ? 8 : 1);
        said.push(table.sitting.view.says.words, table.sitting.view.heat?.words ?? '');
      }
      expect(table.sitting.view.over!.how).toBe('thrown out');
      // Coming closer, having the shoe shuffled, and hanging up.
      const names = said.join(' ').match(/Gus|Dub|Mr\. Pruitt/g)!;
      expect(new Set(names)).toEqual(new Set([BOSS_NAMES[boss]]));
      expect(said.join(' ')).toContain(shuffleText(boss));
      expect(said.at(-2)).toContain(THROWN_OUT_WORDS[boss]);
    }
  });

  test('measures winning in this table’s bets, so that a few of them are never noticed', () => {
    /** Wins this many bets in the first hand, and after that every hand is a push. */
    const after = (ahead: number, smallest: number, tips = 0) => {
      let shoes = 0;
      const { sitting, settle } = dealt('', {
        ...watched('elsewhere'),
        rules: { ...RENO, dealtBeforeShuffle: 0.02 },
        smallestBet: dollars(smallest),
        cash: dollars(100_000),
        shuffle: () => stackedShoe(2, ranksIn(`9 10 10 9 ${shoes++ === 0 ? 7 : 9}`)),
      });
      const said = new Set<string>();
      for (let hand = 0; hand < 20; hand++) {
        if (hand > 0 && hand <= tips) sitting.pull('tip');
        for (let bet = 0; bet < (hand === 0 ? ahead : 1); bet++) sitting.addChip(dollars(smallest));
        sitting.deal();
        settle();
        sitting.play('stand');
        said.add(settle().heat!.words);
      }
      return said.has('You’ve been lucky a while. Gus looks over.');
    };
    for (const smallest of [5, 25, 1_000]) {
      const noticed = [1, 14, 15].map((ahead) => after(ahead, smallest));
      expect([smallest, ...noticed]).toEqual([smallest, false, false, true]);
    }
    // What's been given away wasn't lost at cards.
    expect(after(15, 25, 4)).toBe(true);
  });

  test('shows the player the door after the hand is paid, and lets them keep everything', () => {
    const table = dealt(WINS, { ...watched('on the phone'), checks: EVERY_COUNT });
    play(table, 1);
    table.sitting.answer(-2);
    table.sitting.carryOn();
    expect(table.sitting.view.heat).toMatchObject({
      nearlyOut: 'one more hand',
      words: 'One more hand and you’re out. Tip, drink or walk, now.',
    });
    expect(table.sitting.view.says.words).toContain('One more hand and you’re out.');
    // Not in the middle of a hand.
    table.sitting.betTheSame();
    table.sitting.deal();
    table.settle();
    expect(table.sitting.view).toMatchObject({ step: 'play', over: null });
    table.sitting.play('stand');
    const view = table.settle();
    // Both hands won, and nobody asks for the count on the way out.
    expect(view).toMatchObject({
      step: 'over',
      heat: null,
      check: null,
      over: { how: 'thrown out', cash: dollars(2_050), won: dollars(50) },
    });
    expect(view.says.words).toMatch(/Gus hangs up.*You keep all of your cash: \$2,050, up \$50\./);
    // It's over, whatever the player tries.
    table.sitting.addChip(dollars(25));
    for (const lever of LEVERS) table.sitting.pull(lever);
    table.sitting.deal();
    expect(table.sitting.view).toBe(view);
    // Coming back another night, they're remembered. Otherwise this would be cheaper than walking.
    const next = dealt(WINS, { heat: true, remembered: table.sitting.remembered });
    expect(next.sitting.view.heat).toMatchObject({
      stage: 'closer',
      words: '“Welcome back.” Gus is walking this way.',
    });
  });
});

describe('an early shuffle', () => {
  test('comes after the count check about the old shoe, and before the next bet', () => {
    const table = dealt(WINS_OF_TWO, {
      ...watched('at the table'),
      others: 1,
      checks: { ...EVERY_COUNT, every: 99 },
      rules: { ...RENO, dealtBeforeShuffle: 0.3 },
    });
    // Nobody asks before this, so the first check is the one that comes with a shuffle.
    let view = play(table, 1);
    while (view.step === 'bet') view = play(table, 1);
    expect(table.events.at(-1)!.type).toBe('shuffle-called');
    expect(view.check).toMatchObject({ question: 'running count' });
    const hands = table.events.filter(({ type }) => type === 'round-over').length;
    // It's 18 cards at least, where the cut card would have come after 31.
    expect(hands).toBe(3);
    table.sitting.answer(-4 * hands);
    expect(table.sitting.view.check!.verdict!.grade.right).toBe(true);
    table.sitting.carryOn();
    view = table.settle();
    expect(view).toMatchObject({ step: 'bet', aids: { running: 0 } });
    expect(view.heat!.words).toBe('Gus nods. The dealer shuffles early.');
    expect(view.says.words).toMatch(/Gus nods\. The dealer shuffles early\. The dealer shuffles\./);
  });

  test('never comes in the middle of a hand, or while the player has a bet down', () => {
    let early = 0;
    for (const [seed, rules] of [HOT_SPRINGS, RENO, LAS_VEGAS].entries()) {
      const random = seededRandom(seed);
      const stage = new StandIn();
      const sitting = new Sitting(
        options({ ...watched('at the table'), rules, others: 3, checks: EVERY_HAND }),
        stage,
      );
      let [inHand, bet] = [false, 0];
      const wrong: string[] = [];
      stage.listen({
        shown: (event) => {
          if (event.type === 'round-started') inHand = true;
          if (event.type === 'round-over') [inHand, bet] = [false, 0];
          if (event.type === 'bet-placed' && event.seat === PLAYER) bet = event.bet;
          const full = event.type === 'shuffled' && event.faceUp.length === 0;
          if (event.type === 'shuffle-called') early += 1;
          if ((full || event.type === 'shuffle-called') && (inHand || bet > 0))
            wrong.push(event.type);
        },
      });
      for (let step = 0; step < 4_000 && sitting.view.step !== 'over'; step++) {
        stage.playback.advance(700);
        anything(sitting, random)?.();
      }
      expect(wrong).toEqual([]);
    }
    expect(early).toBeGreaterThan(5);
  });

  test('has the bet after it judged by the new shoe', () => {
    // Nothing but low cards, so that anybody would raise. Then the pit boss has it shuffled.
    const low = '5 6 4 6 2 3 3 ';
    const rules = { ...RENO, dealtBeforeShuffle: 0.12 };
    const graded = (heat: boolean) => {
      const table = dealt(low, { ...watched('at the table', { heat }), rules });
      table.bet();
      table.sitting.play('hit');
      table.settle();
      table.sitting.play('stand');
      table.settle();
      table.sitting.addChip(dollars(100));
      table.sitting.deal();
      const { grade } = table.notes.at(-1) as Extract<Note, { type: 'bet' }>;
      return [table.sitting.view.aids.running, grade.right];
    };
    expect(graded(false)).toEqual([7, true]);
    expect(graded(true)).toEqual([0, false]);
  });
});

describe('sitting out', () => {
  test('is only there when somebody else plays', () => {
    const offered = (others: number) => {
      const { sitting } = dealt('', { ...watched('closer'), others });
      const { levers } = sitting.view.heat!;
      sitting.pull('sit out');
      return [LEVERS.filter((lever) => lever in levers), sitting.view.step];
    };
    expect(offered(0)).toEqual([['walk away', 'tip', 'drink'], 'bet']);
    expect(offered(1)).toEqual([[...LEVERS], 'watch']);
  });

  test('takes the bet back, deals to the others, and still moves and asks for the count', () => {
    const table = dealt(WINS_OF_TWO, {
      ...watched('at the table'),
      others: 1,
      checks: EVERY_COUNT,
    });
    // The second player's hand: 10 and 10, against 10 and 10.
    table.sitting.addChip(dollars(100));
    const { length } = table.events;
    table.sitting.pull('sit out');
    expect(table.sitting.view).toMatchObject({ step: 'watch', bet: 0 });
    const view = table.settle();
    const seats = table.events
      .slice(length)
      .flatMap((event) => ('seat' in event && event.type === 'card-dealt' ? event.seat : []));
    expect(new Set(seats)).toEqual(new Set([1]));
    expect(view).toMatchObject({ step: 'check', cash: dollars(2_000) });
    table.sitting.answer(-4);
    expect(table.sitting.view.check!.verdict!.grade.right).toBe(true);
    table.sitting.carryOn();
    expect(stageOf(table.settle())).toBe('at the table');
    // No bet was made, so there's none to judge. The count check is all there is.
    expect(table.notes.map(({ type }) => type)).toEqual(['count-check']);
  });

  test('does not make the next bet look like a jump, and does not hide one either', () => {
    const after = (first: number, then: number) => {
      const table = dealt(WINS_OF_TWO, { ...watched('elsewhere'), others: 1 });
      play(table, first);
      table.sitting.pull('sit out');
      table.settle();
      for (let chip = 0; chip < then; chip++) table.sitting.addChip(dollars(25));
      table.sitting.deal();
      return stageOf(table.sitting.view);
    };
    expect(after(4, 4)).toBe('elsewhere');
    expect(after(4, 8)).toBe('elsewhere');
    expect(after(1, 4)).toBe('glancing');
  });

  test('is over for a while after two, until the dealer has seen some bets', () => {
    const cards = seededRandom(4);
    const table = dealt('', {
      ...watched('closer'),
      others: 1,
      shuffle: (all) => shuffle(all, cards),
    });
    const offered: unknown[] = [];
    for (let hand = 0; hand < 9; hand++) {
      const why = table.sitting.view.heat!.levers['sit out'];
      offered.push(why);
      if (why === null) table.sitting.pull('sit out');
      else {
        // It can't be pressed now, and does nothing.
        const { view } = table.sitting;
        table.sitting.pull('sit out');
        expect(table.sitting.view).toBe(view);
        table.sitting.addChip(dollars(25));
        table.sitting.deal();
      }
      for (let step = 0; step < 9 && table.settle().step !== 'bet'; step++) {
        table.sitting.insure(false);
        table.sitting.play('stand');
      }
    }
    const later = 'play first';
    expect(offered).toEqual([null, null, later, later, later, null, later, later, later]);
  });
});

describe('a tip', () => {
  test('costs one smallest bet, gets the pit boss off the phone, and goes on no report card', () => {
    const table = dealt(WINS, watched('on the phone'));
    table.sitting.pull('tip');
    expect(table.sitting.view).toMatchObject({
      step: 'bet',
      cash: dollars(1_975),
      heat: { stage: 'at the table', tip: dollars(25) },
    });
    expect(table.sitting.view.heat!.words).toBe(
      'The dealer vouches for you. Gus hangs up. He’s staying, though.',
    );
    expect(table.sitting.view.says.words).toBe(table.sitting.view.heat!.words);
    table.sitting.pull('tip');
    expect(table.sitting.view.cash).toBe(dollars(1_950));
    expect(table.sitting.view.heat!.words).toBe('The dealer vouches again, more quietly.');
    expect(table.notes).toEqual([]);
    // It's not a loss at cards, but it's gone.
    table.sitting.pull('walk away');
    expect(table.sitting.view.over).toMatchObject({ cash: dollars(1_950), won: -dollars(50) });
  });

  test('is one of this table’s bets, whatever those are', () => {
    for (const smallest of [5, 1_000]) {
      const { sitting } = dealt('', {
        ...watched('closer'),
        smallestBet: dollars(smallest),
        cash: dollars(smallest * 3),
      });
      expect(sitting.view.heat!.tip).toBe(dollars(smallest));
      sitting.pull('tip');
      sitting.pull('tip');
      // The last one is for the next bet.
      expect(sitting.view.heat!.levers.tip).toBe('needs the cash');
      sitting.pull('tip');
      expect(sitting.view.cash).toBe(dollars(smallest));
    }
  });

  test('is not taken from the last chips a player needs for a bet', () => {
    const tips = (cash: number, bet = false) => {
      const { sitting, settle } = dealt('', { ...watched('closer'), cash: dollars(cash) });
      if (bet) sitting.addChip(dollars(25));
      settle();
      const why = sitting.view.heat!.levers.tip;
      sitting.pull('tip');
      return [why, sitting.view.cash / 100];
    };
    expect(tips(50)).toEqual([null, 25]);
    expect(tips(49)).toEqual(['needs the cash', 49]);
    // With the bet on the table already, the rest can go.
    expect(tips(50, true)).toEqual([null, 0]);
    expect(tips(49, true)).toEqual(['needs the cash', 24]);
    // A chip that's still in the air is gone from the player's cash already.
    const { sitting } = dealt('', { ...watched('closer'), cash: dollars(60) });
    sitting.addChip(dollars(25));
    sitting.addChip(dollars(25));
    expect(sitting.view.heat!.levers.tip).toBe('needs the cash');
  });
});

test('the last warning names what still helps, and nothing else', () => {
  const last = (change: Partial<Heat>, others = 1, cash = 2_000) => {
    const remembered = { ...heatAt('on the phone'), suspicion: 98, ...change };
    const chosen = { heat: true, remembered, others, cash: dollars(cash) };
    return dealt(WINS_OF_TWO, chosen).sitting.view.heat!.words.replace(/^One more.*out\. /, '');
  };
  expect(last({})).toBe('Tip, drink, sit out or walk, now.');
  expect(last({}, 0)).toBe('Tip, drink or walk, now.');
  // The sixth tip changes nobody's mind, and there's no second drink before the first is empty.
  expect(last({ tips: 6 })).toBe('Drink, sit out or walk, now.');
  expect(last({ drinks: 3, drinkLasts: 1 })).toBe('Tip, sit out or walk, now.');
  // Nobody can tip who needs the chips to play.
  expect(last({}, 1, 30)).toBe('Drink, sit out or walk, now.');
  // And the dealer wants a bet from somebody who has just sat out two.
  expect(last({ tips: 6, drinks: 9, owes: 6 })).toBe('Walk, now.');
});

test('the last hand is called that while it is played, unless it is sat out', () => {
  const table = dealt(WINS_OF_TWO, { ...watched('on the phone'), others: 1 });
  play(table, 1);
  table.sitting.addChip(dollars(25));
  table.sitting.deal();
  expect(table.sitting.view.heat).toMatchObject({
    nearlyOut: 'this hand',
    words: 'This is your last hand here.',
  });
  table.settle();
  expect(table.sitting.view.says.words).toContain('This is your last hand here.');
  // A jump during the call has the same end, and says why.
  const jumper = dealt(WINS_OF_TWO, { ...watched('on the phone'), others: 1 });
  play(jumper, 1);
  jumper.sitting.pull('drink');
  for (let chip = 0; chip < 8; chip++) jumper.sitting.addChip(dollars(25));
  jumper.sitting.deal();
  expect(jumper.sitting.view.heat!.words).toMatch(/^That was a big jump\./);
});

test('the same thing done twice is said twice', () => {
  // Far enough into this stage that he stays there.
  const remembered = { ...heatAt('closer'), suspicion: 69 };
  const { sitting } = dealt(WINS, { heat: true, remembered });
  const before = sitting.view.says.number;
  const said = [1, 2, 3].map(() => {
    sitting.pull('tip');
    return [sitting.view.says.number - before, sitting.view.says.words];
  });
  expect(said).toEqual([
    [1, 'The dealer vouches for you. That helps a little.'],
    [2, 'The dealer vouches again, more quietly.'],
    [3, 'The dealer vouches again, more quietly.'],
  ]);
});

test('something done at the last moment says that it bought a hand', () => {
  const table = dealt(WINS_OF_TWO, { ...watched('on the phone'), others: 1 });
  play(table, 1);
  expect(table.sitting.view.heat!.nearlyOut).toBe('one more hand');
  table.sitting.pull('sit out');
  expect(table.sitting.view.heat!.words).toBe('You sit this one out. Gus is still on the phone.');
  const { heat, says } = table.settle();
  expect(heat).toMatchObject({ stage: 'on the phone', nearlyOut: null });
  expect(heat!.words).toBe('That bought you a hand. Gus is still on the phone.');
  expect(says.words).toContain(heat!.words);
});

describe('a drink', () => {
  test('is free, and has a stranger talk through the next four hands, whenever a card matters', () => {
    // The dealer has 16 and takes another card, and that's no moment to talk.
    const table = dealt(hands('T T 9 6 8', 7), watched('on the phone'));
    table.sitting.pull('drink');
    expect(table.sitting.view).toMatchObject({
      cash: dollars(2_000),
      heat: { stage: 'at the table', chatter: null, levers: { drink: 'still has one' } },
    });
    const heard: (string | null)[][] = [];
    const moments = new Set<string>();
    for (let hand = 0; hand < 5; hand++) {
      const lines: (string | null)[] = [];
      const stop = table.stage.listen({
        shown: ({ type }) => {
          const now = table.sitting.view.heat!.chatter;
          if (now === (lines.at(-1) ?? null)) return;
          lines.push(now);
          moments.add(type);
        },
      });
      const { heat } = play(table, 1);
      stop();
      heard.push(lines);
      // It's quiet again when it's time to bet.
      expect(heat!.chatter).toBeNull();
      expect(heat!.levers.drink).toBe(hand < 3 ? 'still has one' : null);
    }
    expect(heard.map((lines) => lines.length)).toEqual([2, 2, 2, 2, 0]);
    // Nothing is said twice.
    expect(new Set(heard.flat()).size).toBe(8);
    for (const line of heard.flat()) expect(CHATTER).toContain(line);
    // The dealer's first card, and the one that was face down.
    expect([...moments]).toEqual(['dealer-dealt', 'dealer-turned-over']);
  });

  test('brings a stranger who says something else on another night', () => {
    const first = (seed: number) => {
      const table = dealt(WINS, { ...watched('closer'), chatter: seededRandom(seed) });
      table.sitting.pull('drink');
      table.sitting.addChip(dollars(25));
      table.sitting.deal();
      return table.settle().heat!.chatter;
    };
    expect(new Set([1, 2, 3, 4, 5, 6].map(first)).size).toBeGreaterThan(2);
    expect(first(3)).toBe(first(3));
  });

  test('that comes after another one is said to be one too many', () => {
    const table = dealt(WINS, watched('at the table'));
    const said: string[] = [];
    for (let drink = 0; drink < 2; drink++) {
      table.sitting.pull('drink');
      said.push(table.sitting.view.heat!.words);
      for (let hand = 0; hand < 4; hand++) play(table, 1);
    }
    expect(said).toEqual([
      'Here’s your drink, and a stranger. That helps a little.',
      'Another one. The last is still full.',
    ]);
  });

  test('is talked about for people who cannot see it too, when it is said and not before', () => {
    const table = dealt(WINS, watched('closer'));
    table.sitting.pull('drink');
    table.sitting.addChip(dollars(25));
    table.sitting.deal();
    while (table.stage.playback.moving?.event.type !== 'dealer-dealt')
      table.stage.playback.advance(20);
    expect(table.sitting.view.heat!.chatter).toBeNull();
    table.settle();
    const { heat, says } = table.sitting.view;
    expect(says.words).toContain(`A stranger says: “${heat!.chatter}”`);
  });
});

describe('walking away', () => {
  test('is safe at any stage, and takes the bet back', () => {
    for (const stage of STAGES) {
      const table = dealt(WINS, watched(stage));
      play(table, 1);
      table.sitting.addChip(dollars(500));
      table.sitting.pull('walk away');
      expect(table.sitting.view).toMatchObject({
        step: 'over',
        heat: null,
        over: { how: 'walked', cash: dollars(2_025), won: dollars(25), hurry: 'soon' },
      });
      expect(table.sitting.view.says.words).toContain('You have $2,025, up $25.');
    }
  });

  test('takes some of the heat along to the next table, and the cash', () => {
    const first = dealt(WINS, watched('on the phone'));
    play(first, 1);
    first.sitting.pull('walk away');
    const { remembered } = first.sitting;
    const cash = first.sitting.view.over!.cash;
    const next = dealt(WINS, { heat: true, remembered, brings: cash, cash: 0 });
    expect(next.sitting.view).toMatchObject({ cash: dollars(2_025), heat: { stage: 'closer' } });
    expect(next.sitting.view.says.words).toContain('Gus is close enough to hear you.');
    // Without a hand played there, a table changes nothing.
    next.sitting.pull('walk away');
    const third = dealt(WINS, { heat: true, remembered: next.sitting.remembered });
    expect(stageOf(third.sitting.view)).toBe('closer');
    // Somebody who arrives with nothing still gets what everybody gets.
    const broke = dealt(WINS, { brings: 0 });
    expect(broke.sitting.view.step).toBe('broke');
    broke.sitting.buyIn();
    expect(broke.sitting.view.cash).toBe(dollars(2_000));
  });

  test('says what the cards came to, and more chips along the way are not a win', () => {
    // 19 against 20, over and over, by somebody who bets everything.
    const { sitting, settle } = dealt(hands('T T 9 T', 6), {
      ...watched('elsewhere'),
      brings: dollars(25),
      cash: dollars(50),
    });
    const lose = (bets: number) => {
      for (let chip = 0; chip < bets; chip++) sitting.addChip(dollars(25));
      sitting.deal();
      settle();
      sitting.play('stand');
      expect(settle()).toMatchObject({ step: 'broke', cash: 0 });
      sitting.buyIn();
    };
    // There's nothing to have before that.
    sitting.buyIn();
    expect(sitting.view.cash).toBe(dollars(25));
    lose(1);
    lose(2);
    sitting.pull('walk away');
    expect(sitting.view.over).toMatchObject({ cash: dollars(50), won: -dollars(75) });
    expect(sitting.view.says.words).toContain('You have $50, down $75.');
  });

  test('after a shuffle that the pit boss asked for is not leaving after a shuffle', () => {
    const table = dealt(WINS, {
      ...watched('at the table'),
      rules: { ...RENO, dealtBeforeShuffle: 0.3 },
      remembered: { ...heatAt('at the table'), hands: 20 },
    });
    let shuffled = false;
    table.stage.listen({ shown: ({ type }) => (shuffled ||= type === 'shuffled') });
    for (let hand = 0; hand < 9 && !shuffled; hand++) play(table, 1);
    expect(table.sitting.view).toMatchObject({ step: 'bet', aids: { running: 0 } });
    expect(table.sitting.view.heat!.words).toBe('Gus nods. The dealer shuffles early.');
    table.sitting.pull('walk away');
    expect(table.sitting.view.over).toMatchObject({ how: 'walked', hurry: null });
  });

  test('right after every shuffle gets talked about', () => {
    // The shoe is shuffled after every hand here, so leaving after one is always right after it.
    const rules = { ...RENO, dealtBeforeShuffle: 0.02 };
    let remembered: Heat | undefined = newHeat();
    const words: string[] = [];
    for (let visit = 0; visit < 3; visit++) {
      const table = dealt('10 10 9 7', { heat: true, remembered, rules });
      words.push(table.sitting.view.heat!.words);
      play(table, 1);
      table.sitting.pull('walk away');
      expect(table.sitting.view.over!.hurry).toBe('after a shuffle');
      expect(table.sitting.view.says.words).toContain('You left right after the shuffle.');
      ({ remembered } = table.sitting);
    }
    expect(words).toEqual([
      'Gus is watching another table.',
      'Gus is watching another table.',
      'You never stay for long. Gus looks over.',
    ]);
  });
});

test('each lever by itself counts as having found out about them', () => {
  for (const lever of ['tip', 'drink', 'sit out'] as const) {
    const table = dealt(WINS_OF_TWO, { ...watched('closer'), others: 1 });
    expect(table.sitting.view.heat!.tried).toBe(false);
    table.sitting.pull(lever);
    expect([lever, table.settle().heat!.tried]).toEqual([lever, true]);
  }
});

test('nothing can be done about the pit boss while a hand is played, or the count is asked for', () => {
  const table = dealt('10 A 9 7 5 5 10 10', { ...watched('closer'), checks: EVERY_HAND });
  const tried: [View['step'], unknown][] = [];
  const tryAll = () => {
    const before = table.sitting.view;
    for (const lever of LEVERS) table.sitting.pull(lever);
    expect(table.sitting.view).toBe(before);
    tried.push([before.step, before.heat!.levers.tip]);
  };
  table.sitting.addChip(dollars(25));
  table.sitting.deal();
  tryAll();
  table.settle();
  tryAll();
  table.sitting.insure(false);
  table.settle();
  tryAll();
  table.sitting.play('stand');
  table.settle();
  tryAll();
  expect(tried).toEqual([
    ['watch', 'between hands'],
    ['insurance', 'between hands'],
    ['play', 'between hands'],
    ['check', 'between hands'],
  ]);
  // And somebody without chips needs those first.
  const broke = dealt('10 10 7 9', { ...watched('closer'), cash: dollars(25) });
  play(broke, 1);
  expect(broke.sitting.view).toMatchObject({
    step: 'broke',
    heat: { levers: { tip: 'no chips' } },
  });
});

describe('the off switch', () => {
  test('takes the pit boss away at once, and everything stops where it was', () => {
    const table = dealt(WINS, { ...watched('on the phone'), others: 1 });
    table.sitting.pull('drink');
    const before = table.sitting.view.heat!;
    table.sitting.addChip(dollars(25));
    table.sitting.deal();
    table.stage.playback.advance(3_000);
    table.sitting.setHeat(false);
    expect(table.sitting.view.heat).toBeNull();
    const events: TableEvent['type'][] = [];
    table.stage.listen({ shown: ({ type }) => events.push(type) });
    table.settle();
    table.sitting.play('stand');
    table.settle();
    // Jumping up and down, over and over, and nobody minds.
    for (const bets of [8, 1, 8, 1, 8]) {
      play(table, bets);
      for (const lever of LEVERS) table.sitting.pull(lever);
      expect(table.sitting.view).toMatchObject({ heat: null, over: null });
    }
    expect(events).not.toContain('shuffle-called');
    // Back on, they haven't forgotten. Otherwise this would be the fifth lever.
    table.sitting.setHeat(true);
    expect(table.sitting.view.heat!.stage).toBe(before.stage);
  });

  test('leaves nothing behind that is still to be said, and nothing old to say later', () => {
    const table = dealt(WINS, watched('elsewhere'));
    play(table, 1);
    table.sitting.pull('drink');
    for (let chip = 0; chip < 8; chip++) table.sitting.addChip(dollars(25));
    table.sitting.deal();
    table.stage.playback.advance(900);
    table.sitting.setHeat(false);
    table.settle();
    // What a screen reader hears next has the hand in it, and nobody from the pit.
    expect(table.sitting.view.says.words).toContain('Bet: $200.');
    expect(table.sitting.view.says.words).not.toMatch(/Gus|jump|stranger/);
    table.sitting.play('stand');
    table.settle();
    table.sitting.setHeat(true);
    expect(table.sitting.view.heat!.words).toBe('Gus keeps looking over.');
  });

  test('knows that the hands in between were played, and how long it has been', () => {
    const table = dealt(WINS_OF_TWO, { ...watched('closer'), others: 1 });
    table.sitting.pull('sit out');
    table.settle();
    table.sitting.pull('sit out');
    table.settle();
    expect(table.sitting.view.heat!.levers['sit out']).toBe('play first');
    // Off and on again in the same moment is no way around that.
    table.sitting.setHeat(false);
    table.sitting.setHeat(true);
    expect(table.sitting.view.heat!.levers['sit out']).toBe('play first');
    table.sitting.setHeat(false);
    for (let hand = 0; hand < 4; hand++) play(table, 1);
    table.sitting.setHeat(true);
    expect(table.sitting.view.heat!.levers['sit out']).toBeNull();
  });

  test('in the middle of a hand that is sat out does no harm', () => {
    const table = dealt(WINS_OF_TWO, { ...watched('on the phone'), others: 1 });
    table.sitting.pull('sit out');
    table.stage.playback.advance(1_000);
    table.sitting.setHeat(false);
    table.sitting.setHeat(true);
    expect(table.settle()).toMatchObject({ step: 'bet', heat: { stage: 'at the table' } });
  });

  test('switched on in the middle of a hand, takes it for one that is played', () => {
    const table = dealt(WINS_OF_TWO, { ...watched('on the phone'), others: 1 });
    table.sitting.setHeat(false);
    table.sitting.addChip(dollars(25));
    table.sitting.deal();
    table.sitting.setHeat(true);
    table.settle();
    table.sitting.play('stand');
    // The call has gone on. If it were a hand sat out, that would have held it up.
    expect(table.settle().heat).toMatchObject({
      stage: 'on the phone',
      nearlyOut: 'one more hand',
    });
  });

  test('leaves a table that never had one exactly the same, with the words and all', () => {
    const visit = (heat: Partial<SittingOptions>) => {
      const random = seededRandom(5);
      const cards = seededRandom(6);
      const stage = new StandIn();
      const seen: string[] = [];
      const sitting = new Sitting(
        options({ others: 2, checks: EVERY_HAND, shuffle: (all) => shuffle(all, cards), ...heat }),
        stage,
      );
      stage.listen({ shown: (event) => seen.push(JSON.stringify([event, sitting.view])) });
      for (let step = 0; step < 2_000; step++) {
        stage.playback.advance(900);
        anything(sitting, random)?.();
      }
      return seen;
    };
    const never = visit({ heat: false });
    const off = visit({ heat: false, remembered: heatAt('on the phone'), boss: 'pruitt' });
    expect(never.length).toBeGreaterThan(1_000);
    expect(off).toEqual(never);
    expect(never.join()).not.toContain('Gus');
  });
});

test('a table with a pit boss never gets stuck, and the way out always leads to another one', () => {
  const random = seededRandom(11);
  const ends = new Set<string>();
  let visits = 0;
  for (const rules of [HOT_SPRINGS, RENO, LAS_VEGAS]) {
    for (const others of [0, 1, 4]) {
      let [brings, remembered]: [number, Heat | undefined] = [dollars(2_000), undefined];
      for (let visit = 0; visit < 12; visit++) {
        const stage = new StandIn();
        const sitting: Sitting = new Sitting(
          options({ rules, others, heat: true, brings, remembered, checks: EVERY_HAND }),
          stage,
        );
        visits += 1;
        for (let step = 0; step < 5_000 && !sitting.view.over; step++) {
          stage.playback.advance(5_000);
          if (sitting.view.step === 'bet' && random() < 0.01) sitting.pull('walk away');
          const next = anything(sitting, random);
          if (next) next();
          else expect([stage.playback.isIdle, sitting.view.step]).not.toEqual([true, 'watch']);
        }
        const { over } = sitting.view;
        expect(over).not.toBeNull();
        ends.add(over!.how);
        [brings, remembered] = [over!.cash, sitting.remembered];
      }
    }
  }
  expect(visits).toBe(108);
  expect(ends).toEqual(new Set(['walked', 'thrown out']));
});

test('the pit boss moves through every stage, and each looks and sounds different', () => {
  // Over and over from the smallest bet to eight times it, by somebody who isn't asked for the count.
  const cards = seededRandom(3);
  const table = dealt('', {
    ...watched('elsewhere'),
    shuffle: (all) => shuffle(all, cards),
    cash: dollars(50_000),
  });
  const { sitting, stage } = table;
  const seen: string[] = [];
  const words = new Map<string, string>();
  for (let hand = 0; hand < 60 && !sitting.view.over; hand++) {
    for (let chip = 0; chip < (hand % 2 ? 8 : 1); chip++) sitting.addChip(dollars(25));
    sitting.deal();
    const { heat } = sitting.view;
    if (seen.at(-1) !== heat!.stage) seen.push(heat!.stage);
    if (!words.has(heat!.stage)) words.set(heat!.stage, heat!.words);
    for (let step = 0; step < 40; step++) {
      stage.playback.advance(60_000);
      if (sitting.view.step === 'bet' || sitting.view.step === 'over') break;
      if (sitting.view.step === 'insurance') sitting.insure(false);
      sitting.play('stand');
    }
    if (sitting.view.heat)
      expect(Math.abs(placeOf(sitting.view) - STAGES.indexOf(seen.at(-1) as never))).toBeLessThan(
        2,
      );
  }
  expect(sitting.view.over!.how).toBe('thrown out');
  expect(sitting.view.over!.reason).toBe('jump');
  expect(sitting.view.says.words).toContain('your bets jumped');
  expect(new Set(seen)).toEqual(new Set(STAGES));
  expect(new Set(words.values()).size).toBe(STAGES.length);
});
