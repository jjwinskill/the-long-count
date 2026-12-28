/** With a shorter pause than this between them, taps in one place are one run. In milliseconds. */
const PAUSE = 600;
/** Taps this near each other are in one place, in pixels. About a thumb. */
const NEAR = 60;

let run = { began: -Infinity, last: -Infinity, x: 0, y: 0 };

/** Keeps track of quick taps in one place. Returns a function that stops it. */
export function watchTaps(): () => void {
  const tapped = ({ clientX: x, clientY: y }: PointerEvent) => {
    const now = performance.now();
    const goesOn = now - run.last < PAUSE && Math.hypot(x - run.x, y - run.y) < NEAR;
    run = { began: goesOn ? run.began : now, last: now, x, y };
  };
  window.addEventListener('pointerdown', tapped, { capture: true });
  return () => window.removeEventListener('pointerdown', tapped, { capture: true });
}

/**
 * Whether the tap that just came belongs to a run that began before this moment. If a button only
 * turned up then, the tap was meant for whatever was there before.
 */
export function tappingSinceBefore(moment: number): boolean {
  return run.began <= moment;
}
