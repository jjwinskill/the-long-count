import { hiLoValue } from '../../../src/counting/hi-lo.ts';
import type { Rank } from '../../../src/engine/card.ts';
import { dollars } from '../../../src/engine/money.ts';
import { HOT_SPRINGS } from '../../../src/engine/rules.ts';

import { FLAT, PERFECT } from '../player.ts';
import { difference, measure, WON_PER_BET } from '../statistics.ts';
import { show, showGain, table, type Bench, type Study } from '../study.ts';

/** A jack, a queen and a king are the same as a ten. */
export const DIFFERENT: readonly Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'A'];

/** What it does to the player's edge when one card has left the deck, for each kind of card. */
export const oneCardGone: Study = {
  name: 'one-card-gone',
  seed: 20,
  run: async (bench) => {
    const whole = await play(bench);
    const rows = [['Nothing', '', `${show(measure(whole, WON_PER_BET), 2, 100)}%`, '']];
    for (const rank of DIFFERENT) {
      const without = await play(bench, rank);
      rows.push([
        rank === 'A' ? 'An ace' : `A ${rank}`,
        counted(rank),
        `${show(measure(without, WON_PER_BET), 2, 100)}%`,
        showGain(difference(without, whole, WON_PER_BET), 2, 100),
      ]);
    }
    return table(['Gone', 'Hi-Lo counts it', 'The player’s edge then', 'Changed by'], rows);
  },
};

function play(bench: Bench, without?: Rank) {
  return bench.rounds({
    setting: {
      rules: HOT_SPRINGS,
      smallestBet: dollars(1),
      others: 0,
      freshShuffle: true,
      ...(without && { without }),
    },
    skill: { ...PERFECT, plays: 'chart', bets: FLAT },
    rounds: bench.many(40e6, 40_000),
  });
}

function counted(rank: Rank): string {
  const value = hiLoValue(rank);
  return value > 0 ? `+${value}` : value < 0 ? `−${-value}` : '0';
}
