import type { ReactNode } from 'react';
import type { Extra } from '../crowd.ts';
import type { Light } from '../drawing.ts';

/** Every picture is drawn on a stage this big, whatever window it ends up in. */
export const STAGE = { width: 1600, height: 740 };

/** Somebody in the crowd. */
export interface Bystander {
  who: Extra;
  /** Where they stand on the stage, and how far down their feet are. */
  x: number;
  y: number;
  /** Someone six feet tall is this many times 1,000 high. */
  size: number;
  facing?: 'left' | 'right';
  /** How far they fade into the haze behind them, from 0 to 1. */
  far: number;
  /** On the far side of the place's own table. */
  behind?: boolean;
}

export interface Place {
  /** For the list of places, and read out by screen readers. */
  name: string;
  light: Light;
  /** What people far away fade into. */
  haze: string;
  /** Where the cast stands, and how big they are. A table is 410 of their thousand high. */
  floor: number;
  size: number;
  /** The light is behind everybody, and their shadows come toward us. */
  shadows?: boolean;
  /** Behind everybody. */
  back: () => ReactNode;
  /** In front of the bystanders who are `behind` it, such as a dealer at a table. */
  middle?: () => ReactNode;
  /** As close as the cast, but behind them: the seat of a car. */
  near?: () => ReactNode;
  /** It has a table of its own in `front`, for people to sit at. */
  table?: true;
  /** In front of everybody: a table, a dashboard. */
  front?: () => ReactNode;
  crowd: readonly Bystander[];
}
