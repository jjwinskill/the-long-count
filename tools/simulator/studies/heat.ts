import { betTableFor, TRUE_COUNT_BETS } from '../../../src/counting/bets.ts';
import { DEALT_BEFORE_SHUFFLE, HOT_SPRINGS, LAS_VEGAS, RENO } from '../../../src/engine/rules.ts';
import { dollars } from '../../../src/engine/money.ts';
import type { Setting } from '../game.ts';
import { rulesOf, USUAL_TABLE } from '../../../src/progress/free-play.ts';
import { findLevel, LAST_NIGHT } from '../../../src/progress/levels.ts';
import { taughtBy, type Skill } from '../player.ts';
import { chance, number, show, table, type Bench, type Study } from '../study.ts';
import { measure, sum } from '../statistics.ts';
import type { Bets, Levers, Visits } from '../visit.ts';

interface Player {
  name: string;
  bets: Bets;
  levers: Levers;
  watched?: false;
}

/** The same players as in the list of what counts as good, which was written before the first run. */
export const PLAYERS = {
  oneStep: { name: 'One step at a time', bets: 'one step at a time', levers: 'none' },
  letter: { name: 'By the bet table, to the letter', bets: 'to the letter', levers: 'none' },
  letterAndLevers: { name: 'To the letter, with levers', bets: 'to the letter', levers: 'some' },
  letterAndWalks: {
    name: 'To the letter, walks when the phone is picked up',
    bets: 'to the letter',
    levers: 'walks',
  },
  jumper: {
    name: 'From smallest to eight times, over and over',
    bets: 'smallest, then eight times',
    levers: 'none',
  },
  jumperAndLevers: {
    name: 'Over and over, with every lever but walking',
    bets: 'smallest, then eight times',
    levers: 'everything',
  },
  onlyGood: {
    name: 'Eight times at good counts, and no bet at bad ones as often as the dealer lets them',
    bets: 'only at good counts',
    levers: 'none',
  },
  onlyGoodAndLevers: {
    name: 'Only at good counts, with levers',
    bets: 'only at good counts',
    levers: 'some',
  },
  hopper: {
    name: 'To the letter, and leaves every table when the count is below 0',
    bets: 'to the letter',
    levers: 'leaves bad shoes',
  },
  twoOfThree: {
    name: 'To the letter, and sits out every bad hand the dealer lets them',
    bets: 'to the letter',
    levers: 'skips bad hands',
  },
  ladder: {
    name: '1, 3, 7 and 15 instead of 1, 2, 4 and 8',
    bets: 'nearly two steps at a time',
    levers: 'none',
  },
  flat: { name: 'Always the smallest', bets: 'always the smallest', levers: 'none' },
  unwatched: {
    name: 'To the letter, with nobody watching',
    bets: 'to the letter',
    levers: 'none',
    watched: false,
  },
} as const satisfies Record<string, Player>;

/** A visit is as long as a level. */
const HANDS = 60;

export function total(pieces: readonly Visits[], what: (visits: Visits) => number): number {
  return sum(pieces.map(what));
}

/** The hand by which half of everybody who's thrown out is gone, and the soonest. */
export function whenThrownOut(
  pieces: readonly Visits[],
): { middle: number; soonest: number } | null {
  const after = new Map<number, number>();
  for (const { thrownOutAfter } of pieces) {
    for (const [hand, times] of Object.entries(thrownOutAfter)) {
      after.set(Number(hand), (after.get(Number(hand)) ?? 0) + times);
    }
  }
  const hands = [...after.keys()].toSorted((one, other) => one - other);
  let left = sum([...after.values()]) / 2;
  for (const hand of hands) {
    left -= after.get(hand)!;
    if (left <= 0) return { middle: hand, soonest: hands[0]! };
  }
  return null;
}

function stagesOf(pieces: readonly Visits[]): string[] {
  const visits = total(pieces, (one) => one.visits);
  const when = whenThrownOut(pieces);
  return [
    ...[1, 2, 3, 4].map((stage) =>
      chance(
        total(pieces, ({ reached }) => reached[stage]!),
        visits,
      ),
    ),
    chance(
      total(pieces, ({ thrownOut }) => thrownOut),
      visits,
    ),
    when ? `${when.middle}, ${when.soonest}` : '',
  ];
}

const STAGE_HEADINGS = [
  'Glance',
  'Closer',
  'At the table',
  'On the phone',
  'Thrown out',
  'After which hand: middle, soonest',
];

/** What the pit boss makes of these kinds of players, and what it costs them. */
export const heat: Study = {
  name: 'heat',
  seed: 16,
  run: async (bench) => {
    const stages: string[][] = [];
    const costs: string[][] = [];
    for (const player of Object.values(PLAYERS) as Player[]) {
      for (const level of [7, 8, 9]) {
        const pieces = await bench.visits({
          setting: findLevel(level),
          skill: taughtBy(level),
          bets: player.bets,
          levers: player.levers,
          heat: player.watched ?? true,
          hands: HANDS,
          visits: bench.many(200_000, 40),
        });
        const who = [player.name, String(level)];
        if (player.watched ?? true) stages.push([...who, ...stagesOf(pieces)]);
        const each = (what: keyof Visits) =>
          number(
            total(pieces, (one) => one[what] as number) / total(pieces, (one) => one.visits),
            2,
          );
        const won = measure(
          pieces.map(({ hands, won }) => ({ rounds: hands, won, bet: 0, squared: 0 })),
          { of: (sums) => sums.won, per: (sums) => sums.rounds },
        );
        costs.push([
          ...who,
          show(won, 2, 100),
          ...(['jumps', 'satOut', 'drinks', 'tips', 'left', 'earlyShuffles'] as const).map(each),
        ]);
      }
    }
    return [
      table(['Player', 'Level', ...STAGE_HEADINGS], stages),
      table(
        [
          'Player',
          'Level',
          'Wins per 100 hands, tips paid',
          'Jumps in a visit',
          'Hands sat out',
          'Drinks',
          'Tips',
          'Tables left',
          'Early shuffles',
        ],
        costs,
      ),
    ].join('\n\n');
  },
};

const reno: Setting = { rules: RENO, smallestBet: dollars(25), others: 2 };
const vegas: Setting = { rules: LAS_VEGAS, smallestBet: dollars(50), others: 4 };

/** Earl's advice for the last night: 16 at +5. */
const WITH_SIXTEEN: Skill = {
  ...taughtBy(9),
  bets: { by: 'true', steps: [...TRUE_COUNT_BETS.steps, { from: 5, bets: 16 }] },
};

/** Tables that no level with heat has, longer visits, and the last night. */
const ELSEWHERE: [name: string, setting: Setting, skill: Skill, hands: number][] = [
  ['One deck, two others', { ...reno, rules: HOT_SPRINGS }, taughtBy(8), HANDS],
  ['Two decks, alone', { ...reno, others: 0 }, taughtBy(8), HANDS],
  ['Two decks, two others', reno, taughtBy(8), HANDS],
  ['Two decks, two others, twice as long', reno, taughtBy(8), 2 * HANDS],
  ['Four decks, alone', { ...vegas, others: 0 }, taughtBy(9), HANDS],
  [
    'Six decks, two others',
    {
      ...vegas,
      others: 2,
      rules: { ...LAS_VEGAS, decks: 6, dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[6] },
    },
    taughtBy(9),
    HANDS,
  ],
  ['The last night by the bet table, 160 hands', LAST_NIGHT, taughtBy(9), 160],
  ['The last night with 16 at +5, 90 hands', LAST_NIGHT, WITH_SIXTEEN, 90],
];

export const heatElsewhere: Study = {
  name: 'heat-elsewhere',
  seed: 17,
  run: async (bench: Bench) => {
    const rows: string[][] = [];
    const { oneStep, letter, letterAndLevers } = PLAYERS;
    for (const [name, setting, skill, hands] of ELSEWHERE) {
      for (const { name: who, bets, levers } of [oneStep, letter, letterAndLevers]) {
        const visits = bench.many(40_000, 20);
        const pieces = await bench.visits({
          setting,
          skill,
          bets,
          levers,
          heat: true,
          hands,
          visits,
        });
        rows.push([name, who, ...stagesOf(pieces)]);
      }
    }
    return table(['Table', 'Player', ...STAGE_HEADINGS], rows);
  },
};

/**
 * Tables in Free Play, each with the bet table that the game goes by there: by the running count with
 * one deck, and by the true count with more.
 */
export const heatInFreePlay: Study = {
  name: 'heat-in-free-play',
  seed: 24,
  run: async (bench: Bench) => {
    const rows: string[][] = [];
    const { oneStep, letter, letterAndLevers } = PLAYERS;
    for (const decks of [1, 2, 4, 6] as const) {
      for (const others of [0, 1, 2, 3, 4]) {
        const rules = rulesOf({ ...USUAL_TABLE, decks });
        for (const { name: who, bets, levers } of [oneStep, letter, letterAndLevers]) {
          const pieces = await bench.visits({
            setting: { rules, smallestBet: dollars(100), others },
            skill: { ...taughtBy(9), bets: betTableFor(rules) },
            bets,
            levers,
            heat: true,
            hands: HANDS,
            visits: bench.many(40_000, 20),
          });
          rows.push([String(decks), String(others), who, ...stagesOf(pieces)]);
        }
      }
    }
    // Nobody has to get up after 60 hands in Free Play.
    const longer: string[][] = [];
    for (const decks of [1, 2, 4, 6] as const) {
      const rules = rulesOf({ ...USUAL_TABLE, decks });
      for (const hands of [2 * HANDS, 5 * HANDS]) {
        for (const { name: who, bets, levers } of [oneStep, letter, letterAndLevers]) {
          const pieces = await bench.visits({
            setting: { rules, smallestBet: dollars(100), others: 2 },
            skill: { ...taughtBy(9), bets: betTableFor(rules) },
            bets,
            levers,
            heat: true,
            hands,
            visits: bench.many(40_000, 20),
          });
          longer.push([String(decks), String(hands), who, ...stagesOf(pieces)]);
        }
      }
    }
    return [
      table(['Decks', 'Other players', 'Player', ...STAGE_HEADINGS], rows),
      `**Longer visits, with two other players**\n\n${table(['Decks', 'Hands', 'Player', ...STAGE_HEADINGS], longer)}`,
    ].join('\n\n');
  },
};
