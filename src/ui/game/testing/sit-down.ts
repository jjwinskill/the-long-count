import { TRUE_COUNT_BETS } from '../../../counting/bets.ts';
import type { TableEvent } from '../../../engine/events.ts';
import { dollars } from '../../../engine/money.ts';
import { RENO } from '../../../engine/rules.ts';
import { seededRandom, shuffle, type RandomSource } from '../../../engine/shuffle.ts';
import { ranksIn, stackedShoe } from '../../../engine/testing/stacked.ts';
import { LEVERS } from '../../../heat/heat.ts';
import { AIDS, type Aids, type AidSetting } from '../../../progress/aids.ts';
import type { CheckRules } from '../../../progress/count-check.ts';
import { findLevel } from '../../../progress/levels.ts';
import type { Note } from '../../../progress/note.ts';
import { Sitting, type SittingOptions } from '../sitting.ts';
import { StandIn } from '../stand-in.ts';

export const EVERY_HAND: CheckRules = {
  ...findLevel(9).checks!,
  every: 1,
  atRandom: false,
  decksLeft: false,
};

export function aids(all: AidSetting, some: Partial<Aids> = {}): Aids {
  return { ...(Object.fromEntries(AIDS.map((aid) => [aid, all])) as Aids), ...some };
}

/** Everything about a sitting that a test doesn't care about. */
export function options(change: Partial<SittingOptions> = {}): SittingOptions {
  const random = seededRandom(1964);
  return {
    rules: RENO,
    smallestBet: dollars(25),
    cash: dollars(2_000),
    others: 0,
    judging: findLevel(8).judging,
    betTable: TRUE_COUNT_BETS,
    playsBy: 'chart and count',
    aids: aids('always'),
    checks: null,
    shuffle: (cards) => shuffle(cards, random),
    random: seededRandom(1),
    heat: false,
    boss: 'gus',
    chatter: seededRandom(2),
    ...change,
  };
}

/** A sitting whose shoe starts with these cards, after the one that's burned. */
export function dealt(ranks: string, change: Partial<SittingOptions> = {}) {
  const stage = new StandIn();
  const notes: Note[] = [];
  const events: TableEvent[] = [];
  const rules = change.rules ?? RENO;
  const sitting = new Sitting(
    options({
      shuffle: () => stackedShoe(rules.decks, ranksIn(`9 ${ranks}`)),
      onNote: (note) => notes.push(note),
      ...change,
    }),
    stage,
  );
  stage.listen({ shown: (event) => events.push(event) });
  /** Lets everything that has happened land. */
  const settle = () => {
    stage.playback.advance(60_000);
    return sitting.view;
  };
  const bet = (chip = 25) => {
    sitting.addChip(dollars(chip));
    sitting.deal();
    return settle();
  };
  return { sitting, stage, notes, events, settle, bet };
}

/** What someone with no idea would do next. Null when there's nothing to do but wait. */
export function anything(sitting: Sitting, random: RandomSource): (() => void) | null {
  const { step, plays, canAskFor, check, bet, insurance, heat } = sitting.view;
  const pick = <T>(from: readonly T[]) => from[Math.floor(random() * from.length)]!;
  if (canAskFor.length > 0 && random() < 0.3) {
    const aid = pick(canAskFor);
    return () => sitting.askFor(aid);
  }
  if (step === 'bet' && heat && random() < 0.15) {
    const lever = pick(LEVERS.filter((one) => heat.levers[one] === null));
    // Leaving is left out, because that's the end of it.
    if (lever !== 'walk away') return () => sitting.pull(lever);
  }
  switch (step) {
    case 'watch':
      return null;
    case 'over':
      return null;
    case 'broke':
      return () => sitting.buyIn();
    case 'bet': {
      const chip = dollars(pick([25, 25, 100]));
      return bet > 0 && random() < 0.7 ? () => sitting.deal() : () => sitting.addChip(chip);
    }
    case 'insurance': {
      const take = random() < 0.5 && insurance!.whyNot === null;
      return () => sitting.insure(take);
    }
    case 'play': {
      const allowed = (['hit', 'stand', 'double', 'split'] as const).filter(
        (play) => plays![play] === null,
      );
      const play = pick(allowed);
      return () => sitting.play(play);
    }
    case 'check': {
      const { verdict, strip } = check!;
      const answer = Math.round(random() * 6 - 3) * strip.step;
      return verdict ? () => sitting.carryOn() : () => sitting.answer(answer);
    }
  }
}
