/** With no longer than this between them, taps in one place are one run. In thousandths of a second. */
const PAUSE = 900;
/** Taps this near each other are in one place, in pixels. */
const NEAR = 30;

let run: { first: Element | null; last: number; x: number; y: number } = {
  first: null,
  last: -Infinity,
  x: 0,
  y: 0,
};

/** Keeps track of quick taps in one place. Returns a function that stops it. */
export function watchTaps(): () => void {
  const tapped = ({ target, clientX: x, clientY: y }: PointerEvent) => {
    const now = performance.now();
    const goesOn = now - run.last < PAUSE && Math.hypot(x - run.x, y - run.y) < NEAR;
    const on = target instanceof Element ? (target.closest('button') ?? target) : null;
    run = { first: goesOn ? run.first : on, last: now, x, y };
  };
  window.addEventListener('pointerdown', tapped, { capture: true });
  return () => window.removeEventListener('pointerdown', tapped, { capture: true });
}

/**
 * Whether the tap that just came is one of a quick run in one place that began on something else.
 * Then it was most likely meant for that, and not for the button that has turned up there since.
 */
export function beganElsewhere(button: Element): boolean {
  return run.first !== button;
}
