import { describe, expect, test } from 'vitest';
import type { TableEvent } from '../../engine/events.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS } from '../../engine/rules.ts';
import { seededRandom, shuffle, type RandomSource } from '../../engine/shuffle.ts';
import { heatAt, LEVERS } from '../../heat/heat.ts';
import { chanceAt, type Drawn } from '../../progress/chance.ts';
import { findLevel } from '../../progress/levels.ts';
import type { Note } from '../../progress/note.ts';
import type { Pace } from '../../table/pace.ts';
import { TALK } from './dealer-words.ts';
import { Sitting, type SavedSitting, type SittingOptions, type View } from './sitting.ts';
import { StandIn } from './stand-in.ts';
import { aids, anything, dealt, EVERY_HAND, options } from './testing/sit-down.ts';

/** A page with the game on it, as it's kept in the browser: as text. */
interface Page {
  sitting: Sitting;
  stage: StandIn;
  notes: Note[];
  /** What has been kept so far, each with what the player saw at that moment. */
  kept: { text: string; view: View; notes: number }[];
  settle(): void;
  /** What there is to save right now, as text. */
  now(): string;
}

interface Kept {
  sitting: SavedSitting;
  drawn: Drawn;
  hands: number;
}

/** Opens a page, on a new table or on a saved one. */
function open(change: Partial<SittingOptions>, saved?: string, pace: Pace = 'full'): Page {
  const from = saved ? (JSON.parse(saved) as Kept) : null;
  const chance = chanceAt(1964, 0, from?.drawn);
  const stage = new StandIn(pace);
  const notes: Note[] = [];
  const kept: Page['kept'] = [];
  let hands = from?.hands ?? 0;
  /** As at a level: every aid is there for three hands, and then on request. */
  const level = { aids: () => aids(hands < 3 ? 'always' : 'on request'), isOver: () => false };
  let sitting: Sitting | null = null;
  sitting = new Sitting(
    options({
      ...change,
      shuffle: (cards) => shuffle(cards, chance.cards),
      random: chance.moments,
      chatter: chance.chatter,
      saved: from?.sitting ?? change.saved,
      ...(change.level && { level }),
      onNote: (note) => {
        notes.push(note);
        if (note.type === 'bet') hands += 1;
      },
      onKeep: (now) => {
        const text = JSON.stringify({ sitting: now, drawn: chance.drawn, hands });
        if (sitting) kept.push({ text, view: sitting.view, notes: notes.length });
      },
    }),
    stage,
  );
  const settle = () => {
    // At the slowest pace every card waits for a tap.
    for (let tap = 0; tap < 100; tap++) {
      stage.playback.advance(60_000);
      stage.playback.tap();
    }
  };
  const now = () => JSON.stringify({ sitting: sitting.saved, drawn: chance.drawn, hands });
  return { sitting, stage, notes, kept, settle, now };
}

/** Without what a screen reader says, which begins again on a new page. */
const seen = (view: View) => JSON.stringify({ ...view, says: null });

/** Tables that between them have everything there is to save. */
const TABLES: [name: string, Partial<SittingOptions>, Pace][] = [
  // The shoe runs out in the middle of a round, and there's a check after every hand.
  [
    'one deck to the last card, with a full table',
    {
      rules: { ...HOT_SPRINGS, dealtBeforeShuffle: 1 },
      others: 4,
      checks: EVERY_HAND,
      cash: dollars(100),
    },
    'full',
  ],
  [
    'a pit boss at the table, and everything on request',
    { heat: true, remembered: heatAt('at the table'), others: 2, aids: aids('on request') },
    'full',
  ],
  [
    'a level with a pit boss on the phone',
    {
      ...levelOptions(8),
      heat: true,
      remembered: heatAt('on the phone'),
      cash: dollars(300),
    },
    'full',
  ],
  ['a card at a time', { ...levelOptions(3), others: 1 }, 'tap'],
  [
    'a pit boss who has the dealer shuffle early, and a stranger who talks',
    {
      ...levelOptions(8),
      others: 4,
      heat: true,
      remembered: heatAt('at the table'),
      cash: dollars(20_000),
    },
    'full',
  ],
  ['a dealer who talks', { ...levelOptions(4), others: 2, dealer: TALK[4]! }, 'full'],
];

/** Bets no more than they have to, and has a drink once the pit boss has gone. */
function carefully(sitting: Sitting, random: RandomSource): (() => void) | null {
  const { step, heat, bet } = sitting.view;
  if (step !== 'bet') return anything(sitting, random);
  if (heat?.stage === 'closer' && heat.levers.drink === null) return () => sitting.pull('drink');
  return bet > 0 ? () => sitting.deal() : () => sitting.addChip(dollars(25));
}

function levelOptions(number: number): Partial<SittingOptions> {
  const { rules, smallestBet, others, judging, betTable, playsBy, checks } = findLevel(number);
  const level = { aids: () => aids('gone'), isOver: () => false };
  return { rules, smallestBet, others, judging, betTable, playsBy, checks, level };
}

describe('a table that’s left at any moment of a hand', () => {
  test('is the same on coming back: what’s on it, what’s been seen, and how the hand comes out', () => {
    const wrong: string[] = [];
    let compared = 0;
    const steps = new Set<string>();
    const cameUp = { early: 0, stranger: 0, dealer: 0 };
    for (const [name, change, pace] of TABLES) {
      const next = name.includes('stranger') ? carefully : anything;
      const page = open(change, undefined, pace);
      for (let move = 0; move < 120 && !page.sitting.view.over; move++) {
        const from = page.kept.length;
        const noted = page.notes.length;
        next(page.sitting, seededRandom(move))?.();
        page.settle();
        const ends = page.now();
        for (const { text, view, notes } of page.kept.slice(from)) {
          const again = open(change, text, pace);
          const { step } = view;
          // With nothing left to show, the next thing happens as soon as it's opened.
          const { sitting } = JSON.parse(text) as Kept;
          const goesOn = step === 'watch' && sitting.seen === sitting.since.length;
          if (!goesOn && seen(again.sitting.view) !== seen(view)) wrong.push(`${name}: ${step}`);
          again.settle();
          if (again.now() !== ends) wrong.push(`${name}: after ${step}`);
          if (seen(again.sitting.view) !== seen(page.sitting.view)) wrong.push(`${name}: the end`);
          // Whatever had been written down already isn't written down twice.
          if (again.notes.length !== page.notes.length - notes) wrong.push(`${name}: the notes`);
          if (notes < noted) wrong.push(`${name}: kept halfway`);
          if (sitting.shufflesEarly) cameUp.early += 1;
          if (sitting.unsaid.length > 0) cameUp[change.dealer ? 'dealer' : 'stranger'] += 1;
          steps.add(step);
          compared += 1;
        }
      }
    }
    expect([...new Set(wrong)]).toEqual([]);
    expect(compared).toBeGreaterThan(1_500);
    // Neither is any use here if it never happens.
    expect(cameUp.early).toBeGreaterThan(2);
    expect(cameUp.stranger).toBeGreaterThan(50);
    expect(cameUp.dealer).toBeGreaterThan(50);
    expect([...steps].toSorted()).toEqual([
      'bet',
      'broke',
      'check',
      'insurance',
      'over',
      'play',
      'watch',
    ]);
  });

  test('is dealt the same cards and asked the same questions after it, however often it’s left', () => {
    /** Plays the same moves, and opens the page again after every one of them if asked to. */
    const play = (leaves: boolean) => {
      const { checks } = findLevel(8);
      const change = { others: 2, aids: aids('on request'), checks, cash: dollars(50_000) };
      let page = open(change);
      const notes: Note[] = [];
      const moves: string[] = [];
      for (let move = 0; move < 300; move++) {
        anything(page.sitting, seededRandom(move))?.();
        page.settle();
        moves.push(seen(page.sitting.view));
        if (!leaves) continue;
        notes.push(...page.notes);
        page = open(change, page.now());
        // Nobody sees a card twice, or a card they shouldn't.
        page.settle();
      }
      return { moves, notes: leaves ? notes : page.notes };
    };
    const [stays, leaves] = [play(false), play(true)];
    expect(leaves.moves).toEqual(stays.moves);
    expect(leaves.notes).toEqual(stays.notes);
    expect(stays.notes.length).toBeGreaterThan(100);
  });
});

test('coming back shows what was already seen at once, and only the rest one by one', () => {
  const page = open({ others: 4 });
  page.sitting.addChip(dollars(25));
  page.sitting.deal();
  // Seven cards or so into the deal.
  page.stage.playback.advance(4_500);
  const text = page.now();
  const { since, seen } = (JSON.parse(text) as Kept).sitting;
  expect(seen).toBeGreaterThan(5);
  expect(since.length - seen).toBeGreaterThan(5);

  const again = open({ others: 4 }, text);
  const shown: TableEvent[] = [];
  again.stage.listen({ shown: (event) => shown.push(event) });
  again.settle();
  expect(shown).toEqual(since.slice(seen));
  // The picture starts from the table as it was before the hand, and gets every card once.
  expect(again.stage.opened!.dealer.cards).toEqual([]);
  expect(again.stage.given).toEqual(since);
  // Once all of it has been seen there's nothing left to go through again, or to save.
  expect((JSON.parse(again.now()) as Kept).sitting).toMatchObject({ since: [], seen: 0 });
});

test('a screen reader hears where things stand on coming back, and never the count in a check', () => {
  const says = (page: Page) =>
    open({ others: 0, checks: EVERY_HAND }, page.now()).sitting.view.says;
  const page = open({ others: 0, checks: EVERY_HAND });
  expect(says(page).words).toMatch(/^Place your bet\. Running count 0\./);
  while (page.sitting.view.step !== 'play') {
    anything(page.sitting, seededRandom(1))?.();
    page.settle();
  }
  // Everything on the table first, because they may have missed any of it.
  expect(says(page).words).toMatch(
    /^Dealer: [^.]+, a face-down card\. Seat 3: [^.]+\. You have (soft )?\d+\. Your turn\. Running count/,
  );
  // And in the middle of the deal, where nobody's turn has come yet.
  const dealing = open({ others: 4, checks: EVERY_HAND });
  dealing.sitting.addChip(dollars(25));
  dealing.sitting.deal();
  dealing.stage.playback.advance(4_500);
  const { words } = open({ others: 4 }, dealing.now()).sitting.view.says;
  expect(words).toContain('Dealer: ');
  expect(words).toContain('Seat 3: ');
  expect(words).not.toContain('Your turn');
  // Before the first card there's nothing to say yet.
  const begun = open({ others: 4 });
  begun.sitting.addChip(dollars(25));
  begun.sitting.deal();
  expect(open({ others: 4 }, begun.now()).sitting.view.says.words).toBe('');
  while (page.sitting.view.step === 'play') {
    page.sitting.play('stand');
    page.settle();
  }
  expect(page.sitting.view.step).toBe('check');
  expect(says(page).words).toBe('');
});

test('a screen reader hears it on coming back with no chips, at insurance, and after the end', () => {
  const says = ({ sitting }: ReturnType<typeof dealt>, change: Partial<SittingOptions> = {}) =>
    dealt('', { ...change, saved: structuredClone(sitting.saved) }).sitting.view.says.words;

  const broke = dealt('10 J 7 9', { cash: dollars(25) });
  broke.bet();
  broke.sitting.play('stand');
  broke.settle();
  expect(says(broke)).toMatch(/^You are out of chips\. Running count −[0-9]\./);

  const insurance = dealt('10 A 9 7');
  insurance.bet();
  expect(says(insurance)).toMatch(
    /^Dealer: ace of \w+, a face-down card\. Seat 3: .+\. You have 19\. Insurance\?/,
  );

  const left = dealt('10 J 9 7', { heat: true });
  left.bet();
  left.sitting.play('stand');
  left.settle();
  left.sitting.pull('walk away');
  expect(says(left, { heat: true })).toBe(left.sitting.view.says.words);
  expect(says(left, { heat: true })).toContain('$2,025');
});

test('nothing on a page that was left changes the one that was opened after it', () => {
  const page = open({ others: 2 });
  const again = open({ others: 2, saved: page.sitting.saved });
  const straight = new Sitting(options({ others: 2, saved: page.sitting.saved }), new StandIn());
  const before = JSON.stringify(straight.saved);
  page.sitting.addChip(dollars(100));
  page.settle();
  expect(JSON.stringify(straight.saved)).toBe(before);
  expect(straight.view).toMatchObject({ bet: 0, cash: dollars(2_000) });
  expect(again.sitting.view.bet).toBe(0);
  expect(LEVERS.length).toBe(4);
});
