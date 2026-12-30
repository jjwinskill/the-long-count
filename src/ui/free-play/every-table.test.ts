import { expect, test } from 'vitest';
import {
  ASKS,
  DECKS,
  OTHERS,
  SMALLEST_BETS,
  USUAL_TABLE,
  type OwnRules,
  type TableChoice,
} from '../../progress/free-play.ts';
import { Regulars } from './testing/regular.ts';

/** Every set of rules that can be picked. The towns' are among them. */
const RULES: OwnRules[] = [true, false].flatMap((dealerHitsSoft17) =>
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

/** Every mix of decks, seats, rules, and somebody watching or not. The rest takes turns. */
const TABLES: [table: TableChoice, heat: boolean][] = DECKS.flatMap((decks) =>
  OTHERS.flatMap((others) =>
    RULES.flatMap((own) => [true, false].map((heat) => ({ decks, others, own, heat }))),
  ),
).map(({ decks, others, own, heat }, at) => [
  {
    ...USUAL_TABLE,
    decks,
    others,
    rulesFrom: 'own',
    own,
    asks: ASKS[(at >> 1) % ASKS.length]!,
    smallestBet: SMALLEST_BETS[at % SMALLEST_BETS.length]!,
  },
  heat,
]);

/**
 * How many hands are played at each. `HANDS=200 npx vitest run src/ui/free-play/every-table.test.ts`
 * is for whenever something about the money, the count or the judging has changed.
 */
const HANDS = Number(process.env.HANDS ?? 4);

test('every mix of decks, seats, rules and heat can be played, with every cent, count and answer right', () => {
  const problems: string[] = [];
  const sum = { hands: 0, pages: 0, tables: 0, right: 0, wrong: 0 };
  const asked = { 'running count': 0, 'true count': 0, 'decks left': 0 };
  TABLES.forEach(([table, heat], at) => {
    // They close the page, change the help, walk away, and get a lot wrong.
    const how = { leaves: 0.06, peeks: 0.5, changes: 0.05, walks: 0.05, knows: 0.6 };
    const regular = new Regulars(table, at + 1, how, { heat });
    regular.playHands(HANDS);
    const { decks, others, own } = table;
    const where = `${decks} decks, ${others} others, ${JSON.stringify(own)}, heat ${heat}`;
    problems.push(...regular.problems.map((problem) => `${where}: ${problem}`));
    for (const what of ['hands', 'pages', 'tables'] as const) sum[what] += regular[what];
    for (const what of ['right', 'wrong'] as const) sum[what] += regular.judged[what];
    for (const what of Object.keys(asked) as (keyof typeof asked)[]) {
      asked[what] += regular.asked[what];
    }
  });
  if (process.env.HANDS) console.log({ ...sum, ...asked, problems: problems.length });
  expect(problems.slice(0, 5)).toEqual([]);
  expect(new Set(TABLES.map((one) => JSON.stringify(one))).size).toBe(4 * 5 * 16 * 2);
  // It would prove nothing if hardly anything had happened.
  expect(sum.hands).toBeGreaterThanOrEqual(HANDS * TABLES.length);
  expect(Math.min(sum.pages, sum.tables, sum.right, sum.wrong)).toBeGreaterThan(TABLES.length);
  expect(Math.min(...Object.values(asked))).toBeGreaterThan(100);
});
