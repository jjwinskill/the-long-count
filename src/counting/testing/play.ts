import { act } from '../../engine/act.ts';
import { dollars } from '../../engine/money.ts';
import { HOT_SPRINGS, type Rules } from '../../engine/rules.ts';
import { seededRandom, shuffle } from '../../engine/shuffle.ts';
import { cardsToShuffle, openTable, SEATS, type Table } from '../../engine/table.ts';
import { stackedShoe } from '../../engine/testing/stacked.ts';
import type { Rank } from '../../engine/card.ts';
import type { Play, TableEvent } from '../../engine/events.ts';

export interface LongRun {
  rules: Rules;
  seed: number;
  /** Counted in actions, not rounds, because broken code might never finish one. */
  actions: number;
  /** Every player starts each round with $10 to this many times $10, and bets $10. */
  tens: number;
}

/** Five players at a full table, who all play what `choose` says and never take insurance. */
export function playALot(
  { rules, seed, actions, tens }: LongRun,
  choose: (table: Table, random: () => number) => Play,
): { made: Record<Play, number>; refused: string[] } {
  const table = openTable(rules, dollars(5));
  const random = seededRandom(seed);
  const made = { hit: 0, stand: 0, double: 0, split: 0 };
  const refused: string[] = [];
  for (let step = 0; step < actions; step++) {
    if (table.waitingFor === 'shuffle') {
      act(table, { type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) });
    } else if (table.waitingFor === 'bets') {
      for (let seat = 0; seat < SEATS; seat++) {
        act(table, { type: 'leave', seat });
        act(table, { type: 'sit', seat, cash: dollars(10 + Math.floor(random() * tens) * 10) });
        act(table, { type: 'bet', seat, bet: dollars(10) });
      }
      act(table, { type: 'deal' });
    } else if (table.waitingFor === 'insurance') {
      act(table, { type: 'insure', seat: table.turn!.seat, take: false });
    } else {
      const type = choose(table, random);
      const refusal = act(table, { type, seat: table.turn!.seat });
      made[type] += 1;
      if (refusal) refused.push(`${type}: ${refusal}`);
    }
  }
  return { made, refused };
}

/** Deals one deck to the last card, to one player who always stands. */
export function dealAWholeDeck(burned: Rank): { events: TableEvent[]; table: Table } {
  const table = openTable({ ...HOT_SPRINGS, dealtBeforeShuffle: 1 }, dollars(5));
  const events: TableEvent[] = [];
  act(table, { type: 'shuffle', shoe: stackedShoe(1, [burned]) }, events);
  act(table, { type: 'sit', seat: 0, cash: dollars(1000) }, events);
  for (let turn = 0; turn < 100 && table.waitingFor !== 'shuffle'; turn++) {
    if (table.waitingFor === 'bets') {
      act(table, { type: 'bet', seat: 0, bet: dollars(5) }, events);
      act(table, { type: 'deal' }, events);
    } else if (table.waitingFor === 'insurance') {
      act(table, { type: 'insure', seat: 0, take: false }, events);
    } else {
      act(table, { type: 'stand', seat: 0 }, events);
    }
  }
  return { events, table };
}
