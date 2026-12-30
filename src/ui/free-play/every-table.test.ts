import { expect, test } from 'vitest';
import {
  DECKS,
  OTHERS,
  RULES_FROM,
  rulesOf,
  SMALLEST_BETS,
  USUAL_TABLE,
  type OwnRules,
  type TableChoice,
} from '../../progress/free-play.ts';
import { ASKS } from '../../progress/free-play.ts';
import { Regulars } from './testing/regular.ts';

/** Every set of rules that can be picked. */
const OWN: OwnRules[] = [true, false].flatMap((dealerHitsSoft17) =>
  (['any-two-cards', '10-or-11'] as const).flatMap((doubleOn) =>
    [true, false].flatMap((doubleAfterSplit) =>
      (['3-to-2', '6-to-5'] as const).map((blackjackPays) => ({
        dealerHitsSoft17,
        doubleOn,
        doubleAfterSplit,
        blackjackPays,
      })),
    ),
  ),
);

/** Every mix of decks, seats, rules and somebody watching, with everything else in turn. */
const TABLES: [TableChoice, heat: boolean][] = DECKS.flatMap((decks) =>
  OTHERS.flatMap((others) =>
    OWN.flatMap((own) =>
      [true, false].map((heat): [TableChoice, boolean] => [
        { ...USUAL_TABLE, decks, others, rulesFrom: 'own', own },
        heat,
      ]),
    ),
  ),
);
const HANDS = Number(process.env.HANDS ?? 6);

test('every mix of decks, seats, rules and heat starts, and every cent, count and answer is right', () => {
  const problems: string[] = [];
  const sum = { hands: 0, pages: 0, tables: 0, right: 0, wrong: 0, running: 0, trues: 0, decks: 0 };
  TABLES.forEach(([choice, heat], at) => {
    if (process.env.MORE && choice.decks === 1) return;
    const table: TableChoice = {
      ...choice,
      asks: ASKS[at % ASKS.length]!,
      smallestBet: SMALLEST_BETS[at % SMALLEST_BETS.length]!,
    };
    const how = { leaves: 0.06, changes: 0.05, walks: 0.05, knows: 0.6 };
    const regular = new Regulars(table, at + 1, how, { heat });
    regular.playHands(HANDS);
    const { decks, others } = table;
    problems.push(
      ...regular.problems.map((one) => `${decks} decks, ${others} others, ${JSON.stringify(table.own)}: ${one}`),
    );
    const { hands, pages, tables, judged, asked } = regular;
    sum.hands += hands;
    sum.pages += pages;
    sum.tables += tables;
    sum.right += judged.right;
    sum.wrong += judged.wrong;
    sum.running += asked['running count'];
    sum.trues += asked['true count'];
    sum.decks += asked['decks left'];
  });
  if (process.env.HANDS) console.log(sum, problems.length, problems.filter((_, i) => i % Math.ceil(problems.length / 14) === 0).join('\n'));
  expect(problems.slice(0, 5)).toEqual([]);
  expect(TABLES.length).toBe(4 * 5 * 16 * 2);
});
void RULES_FROM; void rulesOf;
