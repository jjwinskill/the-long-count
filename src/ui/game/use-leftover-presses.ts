import { useEffect, useRef } from 'react';

/** With no longer than this between them, presses are one run, as in `taps.ts`. In milliseconds. */
const PAUSE = 900;
/** Presses this near each other are in one place, in pixels. */
const NEAR = 40;
/** Nobody taps on for longer than this without having seen that there's something else now. */
const LONGEST = 4_000;

/**
 * Whoever reads a scene with one press after another presses once too often at the end of it, and
 * the table underneath would take that for a bet, with the money that they've just been lent. So for
 * as long as the run of presses goes on, in the same place or with the keys that read a scene, they
 * do nothing. Anything else is meant, and works at once.
 */
export function useLeftoverPresses(isThere: boolean): void {
  const last = useRef({ at: -Infinity, x: -Infinity, y: -Infinity });

  // While it's there: when and where it was pressed last.
  useEffect(() => {
    if (!isThere) return;
    const pressed = (event: MouseEvent | KeyboardEvent) => {
      last.current.at = performance.now();
      // A key has no place, and neither has a click that a screen reader sends.
      const isBareClick = event.type === 'click' && event.detail === 0;
      if (event instanceof KeyboardEvent || isBareClick) return;
      Object.assign(last.current, { x: event.clientX, y: event.clientY });
    };
    const kinds = ['pointerdown', 'keydown', 'click'] as const;
    for (const kind of kinds) window.addEventListener(kind, pressed, { capture: true });
    return () => {
      for (const kind of kinds) window.removeEventListener(kind, pressed, { capture: true });
    };
  }, [isThere]);

  // And right after it.
  useEffect(() => {
    if (isThere || last.current.at === -Infinity) return;
    const over = performance.now() + LONGEST;
    /** Whether the finger that's down now is one of them. The click comes after it. */
    let isLeftover = false;
    const goesOn = () => {
      const now = performance.now();
      return now - last.current.at < PAUSE && now < over;
    };
    const drop = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      last.current.at = performance.now();
    };
    const pointerDown = (event: PointerEvent) => {
      const { x, y } = last.current;
      isLeftover = goesOn() && Math.hypot(event.clientX - x, event.clientY - y) < NEAR;
      if (isLeftover) drop(event);
      else stop();
    };
    const keyDown = (event: KeyboardEvent) => {
      if (['Enter', ' ', 'ArrowRight', 'Escape'].includes(event.key) && goesOn()) drop(event);
      else if (event.key !== 'Shift') stop();
    };
    const click = (event: MouseEvent) => {
      // A screen reader only sends the click, and that has no count.
      if (isLeftover || (event.detail === 0 && goesOn())) drop(event);
      isLeftover = false;
    };
    const listen = { capture: true };
    window.addEventListener('pointerdown', pointerDown, listen);
    window.addEventListener('keydown', keyDown, listen);
    window.addEventListener('click', click, listen);
    function stop() {
      window.removeEventListener('pointerdown', pointerDown, listen);
      window.removeEventListener('keydown', keyDown, listen);
      window.removeEventListener('click', click, listen);
    }
    return stop;
  }, [isThere]);
}
