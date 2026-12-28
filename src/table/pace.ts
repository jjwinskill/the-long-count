import type { TableEvent } from '../engine/events.ts';

/** How fast the dealer goes. With `tap`, every card waits for the player. */
export type Pace = 'tap' | 'slow' | 'medium' | 'brisk' | 'full';

export const PACES: readonly Pace[] = ['tap', 'slow', 'medium', 'brisk', 'full'];

/** How long one event takes, in thousandths of a second. */
export interface Beat {
  /** A pause before it starts, to take in what's there. */
  wait: number;
  /** From its start until it's on the screen: a card lands, chips arrive. */
  move: number;
  /** From then until the next one may start. */
  rest: number;
}

/** Full speed is a card every 600, from the table in docs/game-design.md. */
const AT_FULL_SPEED: Readonly<Record<TableEvent['type'], Beat>> = {
  'card-dealt': { wait: 0, move: 380, rest: 220 },
  'dealer-dealt': { wait: 0, move: 380, rest: 220 },
  'dealer-dealt-face-down': { wait: 0, move: 380, rest: 220 },
  'dealer-turned-over': { wait: 160, move: 380, rest: 260 },
  'dealer-checked': { wait: 100, move: 520, rest: 100 },
  'turn-started': { wait: 0, move: 0, rest: 160 },
  played: { wait: 0, move: 260, rest: 60 },
  'insurance-offered': { wait: 0, move: 0, rest: 160 },
  'insurance-answered': { wait: 0, move: 260, rest: 60 },
  'insurance-settled': { wait: 100, move: 300, rest: 60 },
  settled: { wait: 60, move: 320, rest: 60 },
  'round-over': { wait: 1300, move: 1150, rest: 150 },
  'bet-placed': { wait: 0, move: 260, rest: 40 },
  'round-started': { wait: 0, move: 0, rest: 200 },
  shuffled: { wait: 200, move: 2400, rest: 200 },
  burned: { wait: 0, move: 380, rest: 220 },
  'cut-card-out': { wait: 0, move: 260, rest: 60 },
  'shuffle-called': { wait: 0, move: 0, rest: 100 },
  'seat-filled': { wait: 0, move: 0, rest: 0 },
  'seat-emptied': { wait: 0, move: 0, rest: 0 },
  'cash-changed': { wait: 0, move: 0, rest: 0 },
};

/** How many times longer everything takes. */
const STRETCH: Readonly<Record<Pace, number>> = {
  full: 1,
  brisk: 1.35,
  medium: 1.8,
  slow: 2.6,
  tap: 1,
};

/** A slow dealer waits longer between cards. The cards themselves don't crawl. */
const MOST_STRETCH_WHILE_MOVING = 1.5;

export function beatFor(event: TableEvent, pace: Pace): Beat {
  const { wait, move, rest } = AT_FULL_SPEED[event.type];
  const whole = (wait + move + rest) * STRETCH[pace];
  const moving = move * Math.min(STRETCH[pace], MOST_STRETCH_WHILE_MOVING);
  const waiting = wait * STRETCH[pace];
  return { wait: waiting, move: moving, rest: whole - waiting - moving };
}

/**
 * Whether this event waits for a tap at the slowest pace. Those are the ones a beginner needs time
 * for: every card, the first bet that's settled, and the cards being cleared away.
 */
export function waitsForTap(event: TableEvent, before: TableEvent | null): boolean {
  switch (event.type) {
    case 'card-dealt':
    case 'dealer-dealt':
    case 'dealer-dealt-face-down':
    case 'dealer-turned-over':
    case 'round-over':
      return true;
    case 'settled':
      // A bust or a blackjack is settled right after its card, which already had a tap.
      return before?.type === 'dealer-dealt' || before?.type === 'dealer-turned-over';
    default:
      return false;
  }
}
