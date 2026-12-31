import { useSyncExternalStore } from 'react';

/** Covers the table while a phone is held upright. The hand waits, exactly where it was. */
export function TurnPhone({
  waits = 'Your table is waiting. Nothing moves until you’re back.',
}: {
  /** What becomes of whatever is under it. */
  waits?: string;
}) {
  return (
    <div className="turn-phone" role="alert">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <rect x="42" y="14" width="36" height="66" rx="6" className="was" />
        <rect x="27" y="62" width="66" height="36" rx="6" />
        <path d="M88 24 a30 30 0 0 1 14 26 m-7 -8 l7 9 l8 -8" />
      </svg>
      <p>Turn your phone sideways</p>
      <p>{waits}</p>
    </div>
  );
}

/** Whether the window is a phone's, and taller than it's wide. */
export function useUpright(): boolean {
  return useSyncExternalStore(onResize, isUpright);
}

export function isUpright(): boolean {
  return window.innerWidth < 520 && window.innerHeight > window.innerWidth;
}

function onResize(listener: () => void): () => void {
  window.addEventListener('resize', listener);
  return () => window.removeEventListener('resize', listener);
}
