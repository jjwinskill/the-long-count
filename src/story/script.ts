import type { PersonId, PoseOf } from './art/people/index.ts';
import type { PlaceId } from './art/places/index.ts';

/**
 * How a scene is written: plain data, with nothing in it that runs. `docs/development.md` has a
 * guide. Everything here is checked again when the scene is read, in `read.ts`.
 */
export interface SceneScript {
  /** For the list of scenes. Players never see it. */
  title: string;
  /** Earl lends money in it. Lines can then say `{stake}`, and `{owed}` for all that he's owed. */
  lends?: true;
  panels: readonly PanelScript[];
}

/** One picture, and what's said while it's up. */
export interface PanelScript {
  place: PlaceId;
  people?: readonly Standing[];
  /** How close to look. `wide`, the whole place, if left out. */
  shot?: 'wide' | 'medium' | 'close';
  /** Who a closer shot looks at. The first of `people` if left out. */
  on?: PersonId;
  /** How the picture moves while it's up. It drifts slowly closer if left out. */
  move?: 'closer' | 'left' | 'right' | 'still';
  /** Whether to leave out the crowd that comes with the place. */
  empty?: boolean;
  /**
   * What the picture shows, for people who can't see it. Written from `place` and `people` if left
   * out, which is usually enough.
   */
  shows?: string;
  /** Who the words like "he" and "woman" in `shows` are about, as in a line. */
  about?: About | readonly About[];
  steps: readonly StepScript[];
}

/** Somebody in the picture: who, what they're doing, and where. */
export type Standing = {
  [Who in PersonId]: {
    who: Who;
    pose: PoseOf<Who>;
    /** From 0 at the left edge to 100 at the right one. */
    at: number;
    /** Toward the middle of the picture if left out. */
    facing?: 'left' | 'right';
    /** Walks in from this side when the picture comes up. */
    enters?: 'left' | 'right';
  };
}[PersonId];

export type StepScript = LineScript | RepliesScript;

export interface LineScript {
  /** Who says it. Leave this and `voice` out for the narrator. */
  who?: PersonId;
  /** Somebody who isn't in the cast, such as `'The radio'`. */
  voice?: string;
  /** What's said. `{name}` is the player's name. */
  say: string;
  /**
   * What's said instead when the dealer has just shuffled, so that the count has started again. Only
   * where Earl lends money, because only then is somebody in the middle of a count.
   */
  shuffled?: string;
  /** What people do while this one line is up. They go back to their pose after it. */
  doing?: { readonly [Who in PersonId]?: PoseOf<Who> };
  /**
   * Who the words like "she", "man" and "sir" in this line are about. Leave it out, and the check
   * takes them for the player, who is never given a gender.
   */
  about?: About | readonly About[];
  /** Who hears it, when it isn't the player: "Yes, sir," said to Calloway. */
  to?: About | readonly About[];
}

/** Somebody in the cast, somebody else, or nobody: "Man, that's cold." */
export type About = PersonId | 'someone' | 'nobody';

/** Two or three things the player can say. */
export interface RepliesScript {
  replies: readonly ReplyScript[];
}

/**
 * One thing to say, and the lines right after it. There's nowhere to write anything else, on
 * purpose: whatever is picked, the scene goes on with the next step.
 */
export interface ReplyScript {
  say: string;
  about?: About | readonly About[];
  to?: About | readonly About[];
  then: readonly LineScript[];
}
