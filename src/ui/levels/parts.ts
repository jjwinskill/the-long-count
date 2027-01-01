import { lazy, type ComponentType } from 'react';
import type { BestTime } from '../../progress/best-time.ts';
import type { Story } from '../../progress/story.ts';
import type { Asked } from './address.ts';
import { NoTable } from './NoTable.tsx';

/**
 * What the player sees around the levels, besides the table and the report card. A part is a scene,
 * by the name of its file in `src/story/scenes/`, a lesson, by the name of its file in
 * `src/ui/lessons/scripts/`, or a screen, such as a rule card. They come one after another, and the
 * game keeps which one the player has got to, and where in it.
 */
export type Part =
  | { scene: string }
  /** `watched` is for a lesson about the pit boss. It's only there while he is. */
  | { lesson: string; watched?: true }
  | { screen: ComponentType<ScreenProps> };

export interface PartProps {
  /** The level that it's a part of. */
  level: number;
  /** What it was last told to keep, or null at its beginning. */
  bookmark: unknown;
  /** Keeps how far the player is, so that they can close the page and carry on from there. */
  onMove: (bookmark: unknown) => void;
  /** `known` are the lessons after this that the player can do without. All of them come if it's left out. */
  onDone: (known?: readonly string[]) => void;
  /** The player knows what this level teaches, so they go on to the next one right away. */
  onSkipLevel: () => void;
  /** How often the level has been tried before. A lesson can be skipped the second time. */
  triesBefore: number;
  reduceMotion: boolean | null;
}

/** What a screen gets, which may have something of its own to shuffle. */
export interface ScreenProps extends PartProps {
  /** Chance for whatever isn't part of the saved game. */
  drawSeed: () => number;
  /** The best time for a deck against the clock. */
  time: BestTime;
}

const SkipTest = lazy(() =>
  import('../lessons/LessonPage.tsx').then(
    ({ SkipTestPage }) => ({ default: SkipTestPage }),
    () => ({ default: NoTable }),
  ),
);

/** The rules of a town, for whoever has just arrived there. */
const RuleCard = lazy(() =>
  import('./RuleCard.tsx').then(
    ({ RuleCard }) => ({ default: RuleCard }),
    () => ({ default: NoTable }),
  ),
);

/** A deck to count against the clock, in the middle of Earl's scene about it. */
const ADeckOfYourOwn = lazy(() =>
  import('./ADeckOfYourOwn.tsx').then(
    ({ ADeckOfYourOwn }) => ({ default: ADeckOfYourOwn }),
    () => ({ default: NoTable }),
  ),
);

/**
 * By level: what comes before it, and what comes after it's been passed, along with the montage.
 * Before another try at a level there are only its lessons, because nobody wants to see a scene or a
 * rule card twice.
 */
export const PARTS: Readonly<
  Record<number, { before?: readonly Part[]; after?: readonly Part[] }>
> = {
  1: {
    before: [
      { scene: 'opening' },
      { screen: SkipTest },
      { lesson: 'hit-or-stand' },
      { lesson: 'doubling' },
      { lesson: 'aces' },
      { lesson: 'splitting' },
      { lesson: 'insurance' },
    ],
  },
  2: { before: [{ scene: 'the-talk' }, { lesson: 'low-cards' }, { lesson: 'card-values' }] },
  3: {
    before: [
      { lesson: 'two-at-a-time' },
      { lesson: 'a-whole-hand' },
      { scene: 'the-club' },
      { screen: RuleCard },
    ],
  },
  4: {
    before: [
      { scene: 'the-whole-deck' },
      { screen: ADeckOfYourOwn },
      { scene: 'after-the-deck' },
      { lesson: 'to-the-shuffle' },
    ],
  },
  5: {
    before: [{ scene: 'closing-time' }, { lesson: 'why-bet-more' }, { lesson: 'how-much' }],
    // For everybody who passes, whatever they won or lost.
    after: [{ scene: 'last-night' }],
  },
  // A first look at the place, what's different there, and then somebody who can explain it.
  6: {
    before: [
      { scene: 'arriving-in-reno' },
      { screen: RuleCard },
      { scene: 'reno-meeting' },
      { lesson: 'why-divide' },
      { lesson: 'round-down' },
      { lesson: 'the-new-bets' },
      { lesson: 'two-numbers' },
    ],
  },
  7: {
    before: [
      { scene: 'one-week' },
      { lesson: 'the-tray' },
      { lesson: 'half-decks' },
      // Last, because whoever has switched him off doesn't get them.
      { lesson: 'gus', watched: true },
      { lesson: 'sit-or-walk', watched: true },
    ],
  },
  8: {
    before: [
      { scene: 'the-truce' },
      { lesson: 'insurance-now' },
      { lesson: 'sixteen-fifteen' },
      { lesson: 'twelve' },
      { lesson: 'by-heart' },
    ],
    // For everybody who passes, whether or not anybody was watching.
    after: [{ scene: 'shown-out' }],
  },
};

/** A lesson about the pit boss. It comes after all the others, so leaving it out moves none of them. */
const isAboutHim = (part: Part) => 'lesson' in part && part.watched === true;

/** What there is to see at this step before its own page, for somebody who's got this far. */
export function partsFor(
  story: Pick<Story, 'step' | 'level' | 'from' | 'triesBefore' | 'known'>,
  asked: Pick<Asked, 'straight' | 'before' | 'from'>,
  /** Whether the pit boss is there, which the player can change at any moment. */
  isWatched = true,
): readonly Part[] {
  if (story.step === 'montage') return PARTS[story.level - 1]?.after ?? [];
  if (story.step !== 'lesson') return [];
  const all = asked.straight
    ? []
    : (PARTS[story.level]?.before ?? []).filter((part) => isWatched || !isAboutHim(part));
  if (story.triesBefore > 0) return all.filter((part) => 'lesson' in part);
  const needed = all.filter((part) => !('lesson' in part && story.known.includes(part.lesson)));
  const isAsked = asked.before && story.level === asked.from;
  return isAsked ? [...needed, { scene: asked.before! }] : needed;
}

/** The lessons of every level up to this one, for somebody who wants to take one again. */
export function lessonsUpTo(
  reached: number,
  isWatched = true,
): { level: number; lessons: string[] }[] {
  return Object.entries(PARTS).flatMap(([number, { before = [] }]) => {
    const level = Number(number);
    const lessons = before
      .filter((part) => isWatched || !isAboutHim(part))
      .flatMap((part) => ('lesson' in part ? [part.lesson] : []));
    return level <= reached && lessons.length > 0 ? [{ level, lessons }] : [];
  });
}
