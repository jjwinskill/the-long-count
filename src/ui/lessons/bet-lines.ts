import type { AnyLevel } from '../../progress/levels.ts';
import { moneyText, signed } from '../../table/words.ts';
import type { BetLine } from './teaching.ts';

/** A level's bet table, the way it's shown to the player: "+1" and "$10", or "True +2" and "$50". */
export function betLines({
  betTable: { by, steps },
  smallestBet,
  money,
}: Pick<AnyLevel, 'betTable' | 'smallestBet' | 'money'>): BetLine[] {
  return steps.map(({ from, bets }, at) => {
    const next = steps[at + 1]?.from;
    let count = signed(from);
    if (from === -Infinity) count = `${signed(next! - 1)} or lower`;
    else if (next === undefined) count += ' or higher';
    else if (next - from > 1) count += ` to ${signed(next - 1)}`;
    // There are two counts by then, and the other one is right beside it.
    if (by === 'true') count = `True ${count}`;
    return { count, bet: moneyText(bets * smallestBet, money) };
  });
}
