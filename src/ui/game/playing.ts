import type { PlaceName } from '../../audio/recordings.ts';
import { dollars, type Cents } from '../../engine/money.ts';
import { DEALT_BEFORE_SHUFFLE, HOT_SPRINGS, LAS_VEGAS, RENO } from '../../engine/rules.ts';
import { RANKS, type Card, type Rank } from '../../engine/card.ts';
import { seededRandom, shuffle } from '../../engine/shuffle.ts';
import type { Rules } from '../../engine/rules.ts';
import { AID_SETTINGS, AIDS, type Aids, type AidSetting } from '../../progress/aids.ts';
import type { CheckRules } from '../../progress/count-check.ts';
import { findLevel, LAST_NIGHT, type AnyLevel } from '../../progress/levels.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import { heatAt, STAGES, type Heat } from '../../heat/heat.ts';
import type { Boss } from './pit-words.ts';
import type { SittingOptions } from './sitting.ts';

/** How often the count is asked for, as the settings put it. */
export const CHECK_CHOICES = {
  never: null,
  'every hand': often(1),
  'every other hand': often(2),
  'now and then': { ...findLevel(8).checks!, every: 4 },
} as const satisfies Record<string, CheckRules | null>;
export type CheckChoice = keyof typeof CHECK_CHOICES;

function often(every: number): CheckRules {
  return { ...findLevel(8).checks!, every, atRandom: false };
}

/** A table to sit down at. Its settings can be changed while playing, and the rest can't. */
export interface Game {
  options: Omit<SittingOptions, 'onNote'>;
  pace: Pace;
  checks: CheckChoice;
  reduceMotion: boolean | null;
  /** Which room and music it has. */
  place: PlaceName;
}

/** What the player can set while playing. */
export interface Chosen {
  pace: Pace;
  aids: Aids;
  checks: CheckChoice;
  heat: boolean;
}

/**
 * The table after this one. It's the same again, with what the player brings from the last and
 * everything they've chosen since.
 */
export function nextTable(
  { options, checks }: Game,
  chosen: Chosen,
  brings: { cash: Cents; remembered: Heat },
): Game['options'] {
  return {
    ...options,
    brings: brings.cash,
    remembered: brings.remembered,
    aids: chosen.aids,
    // A level has checks of its own, which aren't among the choices.
    checks: chosen.checks === checks ? options.checks : CHECK_CHOICES[chosen.checks],
    heat: chosen.heat,
  };
}

const TOWNS: Readonly<Record<string, { rules: Rules; boss: Boss }>> = {
  'hot-springs': { rules: HOT_SPRINGS, boss: 'dub' },
  reno: { rules: RENO, boss: 'gus' },
  'las-vegas': { rules: LAS_VEGAS, boss: 'pruitt' },
};

const USUAL_AIDS: Aids = {
  'card values': 'always',
  'running count': 'always',
  'true count': 'on request',
  'bet advice': 'on request',
  'play advice': 'on request',
};

/**
 * The table everyone gets for now, with whatever the address asks for instead. The levels and Free
 * Play will each set up their own. docs/development.md lists what can be asked for.
 */
export function gameFrom(search: string, chance: () => number): Game {
  const asked = new URLSearchParams(search);
  const { rules: town, boss } = TOWNS[asked.get('town') ?? 'reno'] ?? TOWNS['reno']!;
  const decks = ([1, 2, 4, 6] as const).find((one) => String(one) === asked.get('decks'));
  const rules = decks ? { ...town, decks, dealtBeforeShuffle: DEALT_BEFORE_SHUFFLE[decks] } : town;
  const asLevel = asked.has('level');
  const level = levelNear(wholeNumber(asked.get('level'), 8));
  const chosen = ranksIn(asked.get('shoe'));
  // With chosen cards nothing is left to chance, so that tests and pictures are always the same.
  const usual = chosen.length > 0 ? 1 : Math.floor(chance() * 2 ** 31);
  const seed = wholeNumber(asked.get('seed'), usual);
  const cards = seededRandom(2 * seed);
  let shoes = 0;
  const checks =
    (Object.keys(CHECK_CHOICES) as CheckChoice[]).find(
      (choice) => choice === asked.get('checks')?.replaceAll('-', ' '),
    ) ?? 'every other hand';
  const motion = asked.get('motion');
  const heat = asked.get('heat');
  return {
    options: {
      rules,
      smallestBet: dollars(wholeNumber(asked.get('smallest'), 25)),
      cash: dollars(wholeNumber(asked.get('cash'), 2_000)),
      others: Math.min(4, wholeNumber(asked.get('others'), 2)),
      judging: level.judging,
      betTable: level.betTable,
      // Playing freely, there's advice for every hand and not only for the plays level 8 teaches.
      playsBy: asLevel ? level.playsBy : 'chart and count',
      aids: aidsIn(asked.get('aids')),
      checks: asLevel ? level.checks : CHECK_CHOICES[checks],
      shuffle: (all) => {
        shoes += 1;
        // Only the first shoe can be chosen, and only as far as the address goes.
        return shoes === 1 && chosen.length > 0 ? stack(all, chosen) : shuffle(all, cards);
      },
      random: seededRandom(2 * seed + 1),
      heat: heat === null ? level.watched : heat !== 'off',
      boss,
      remembered: startingHeat(heat),
      // Below 0, where nothing else takes its numbers from.
      chatter: seededRandom(-1 - seed),
    },
    pace: PACES.find((known) => known === asked.get('pace')) ?? 'medium',
    checks,
    reduceMotion: motion === null ? null : motion === 'reduced',
    place: PLACES_IN_TOWN[asked.get('town') ?? ''] ?? 'reno',
  };
}

/** The pit boss at one of their stages from the start, for having a look at it. */
function startingHeat(asked: string | null): Heat | undefined {
  const stage = STAGES.find((known) => known.replaceAll(' ', '-') === asked);
  return stage && heatAt(stage);
}

/** The last night is one too. A number that's no level gets the nearest one. */
function levelNear(number: number): AnyLevel {
  return number >= LAST_NIGHT.level ? LAST_NIGHT : findLevel(Math.max(1, number));
}

/** Five settings in the order of `AIDS`, by their first letters: `a,a,o,g,g`. */
function aidsIn(text: string | null): Aids {
  if (text === null) return USUAL_AIDS;
  const settings = text.split(',');
  const setting = (index: number): AidSetting =>
    AID_SETTINGS.find((known) => known[0] === settings[index]?.[0]) ?? 'gone';
  return Object.fromEntries(AIDS.map((aid, index) => [aid, setting(index)])) as Aids;
}

/** Cards by their ranks alone, as they're written in an address. */
export function ranksIn(text: string | null): Rank[] {
  return (text ?? '')
    .split(/[\s,]+/)
    .filter(Boolean)
    .map((word) => {
      const rank = RANKS.find((known) => known === word.toUpperCase());
      if (!rank) throw new Error(`"${word}" isn't a card.`);
      return rank;
    });
}

/** One card to burn, then the wanted ones in turn, then the rest in an order that never changes. */
export function stack(all: readonly Card[], wanted: readonly Rank[]): Card[] {
  const rest = shuffle(all, seededRandom(1964));
  const first = wanted.map((rank) => {
    const at = rest.findIndex((card) => card.rank === rank);
    const [card] = at < 0 ? [] : rest.splice(at, 1);
    if (!card) throw new Error(`There aren't that many of ${rank} in the shoe.`);
    return card;
  });
  const burned = rest.pop();
  return [...(burned ? [burned] : []), ...first, ...rest];
}

function wholeNumber(text: string | null, otherwise: number): number {
  const number = Number(text);
  return text !== null && Number.isInteger(number) && number >= 0 ? number : otherwise;
}

/** Where a table with each town's rules is, until the levels say so themselves. */
const PLACES_IN_TOWN: Readonly<Record<string, PlaceName>> = {
  'hot-springs': 'club',
  'las-vegas': 'stripCasino',
};
