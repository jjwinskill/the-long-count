import { bestPlay } from '../../counting/strategy.ts';
import { dollars, type Cents } from '../../engine/money.ts';
import { shuffle, type RandomSource } from '../../engine/shuffle.ts';
import { cardsToShuffle, SEATS, type Table } from '../../engine/table.ts';
import type { Action } from '../../engine/why-not.ts';

/** What someone sits down with, and buys in for again when it's nearly gone. */
const BUY_IN = 80;

/**
 * What happens next at a table that plays itself: everyone follows the chart, bets what they feel
 * like, and now and then takes insurance. Until session 6 brings the controls.
 */
export function nextActions(table: Table, random: RandomSource): Action[] {
  const seat = table.turn?.seat ?? 0;
  switch (table.waitingFor) {
    case 'shuffle':
      return [{ type: 'shuffle', shoe: shuffle(cardsToShuffle(table), random) }];
    case 'insurance': {
      const { cash, hands } = table.seats[seat]!;
      return [{ type: 'insure', seat, take: random() < 0.2 && cash >= hands[0]!.bet / 2 }];
    }
    case 'play':
      return [{ type: bestPlay(table, null), seat }];
    case 'bets':
      return [
        ...Array.from({ length: SEATS }, (_, seat) => bet(table, seat, random)).flat(),
        { type: 'deal' },
      ];
  }
}

function bet(table: Table, seat: number, random: RandomSource): Action[] {
  const { smallestBet } = table;
  const cash = table.seats[seat]?.cash ?? 0;
  const most = smallestBet * 8;
  const actions: Action[] = [];
  if (!table.seats[seat]) actions.push({ type: 'sit', seat, cash: smallestBet * BUY_IN });
  else if (cash < most) actions.push({ type: 'change-cash', seat, change: smallestBet * BUY_IN });
  return [...actions, { type: 'bet', seat, bet: amount(smallestBet, random) }];
}

/** Mostly small bets, with a big one here and there. */
function amount(smallest: Cents, random: RandomSource): Cents {
  const steps = [1, 1, 1, 1.4, 2, 2, 3, 4, 8];
  const bet = smallest * steps[Math.floor(random() * steps.length)]!;
  return Math.round(bet / dollars(5)) * dollars(5);
}
