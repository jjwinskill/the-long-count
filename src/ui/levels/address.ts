import { FINISHED_LEVEL, LAST_NIGHT, LEVELS } from '../../progress/levels.ts';
import { PACES, type Pace } from '../../table/pace.ts';
import { ranksIn, stack } from '../game/playing.ts';
import type { Arrange } from './playthrough.ts';

/** What an address with `story` in it asks for. The rest of it is for trying things out. */
export interface Asked {
  /** The level to begin at, or null for the game itself, from the title on. */
  from: number | null;
  /** Settles every shoe and every question. By chance if it's null. */
  seed: number | null;
  /** The first shoe, with the cards that were asked for on top. */
  firstShoe: Arrange | null;
  /** Instead of each level's own. */
  pace: Pace | null;
  reduceMotion: boolean | null;
  /** A scene to have before the first table, to see how it fits. */
  before: string | null;
  /** Straight to the tables, without the scenes and lessons before them. */
  straight: boolean;
  /** Straight to Free Play, without the title before it. */
  freePlay: boolean;
  /** The level that the story goes to. Whoever tries out a level gets to see all there is. */
  finished: number;
}

/** The plain address is the game, and `?story=6` begins at level 6. docs/development.md has the others. */
export function readAsked(search: string): Asked {
  const asked = new URLSearchParams(search);
  const level = Number(asked.get('story'));
  const seed = asked.get('seed');
  const wanted = ranksIn(asked.get('shoe'));
  const motion = asked.get('motion');
  const from = LEVELS.some((one) => one.level === level) ? level : null;
  const finished = /^\d{1,2}$/.exec(asked.get('finished') ?? '');
  return {
    from,
    seed: seed !== null && /^\d{1,9}$/.test(seed) ? Number(seed) : null,
    firstShoe: wanted.length > 0 ? (cards) => stack(cards, wanted) : null,
    pace: PACES.find((pace) => pace === asked.get('pace')) ?? null,
    reduceMotion: motion === null ? null : motion === 'reduced',
    before: asked.get('before'),
    straight: asked.has('straight'),
    freePlay: asked.has('free-play'),
    finished: from !== null ? LAST_NIGHT.level : finished ? Number(finished[0]) : FINISHED_LEVEL,
  };
}
