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
 * do nothing. Anything else is meant, and works at once. Somebody with two thumbs has two places.
 *
 * `blind` is for something that comes by surprise: for so many milliseconds a press anywhere is one of
 * them, because nobody can have seen yet what's new.
 */
export function useLeftoverPresses(isThere: boolean, blind = 0): void {
  const last = useRef({ at: -Infinity, places: [] as { at: number; x: number; y: number }[] });

  // While it's there: when and where it was pressed last.
  useEffect(() => {
    if (!isThere) return;
    const pressed = (event: MouseEvent | KeyboardEvent) => {
      const at = performance.now();
      last.current.at = at;
      // A key has no place, and neither has a click that a screen reader sends.
      const isBareClick = event.type === 'click' && event.detail === 0;
      if (event instanceof KeyboardEvent || isBareClick) return;
      const recent = last.current.places.filter((place) => at - place.at < PAUSE);
      last.current.places = [...recent, { at, x: event.clientX, y: event.clientY }];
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
    const since = performance.now();
    const over = since + LONGEST;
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
      const isNear = ({ x, y }: { x: number; y: number }) =>
        Math.hypot(event.clientX - x, event.clientY - y) < NEAR;
      const isTooSoon = performance.now() - since < blind;
      isLeftover = goesOn() && (isTooSoon || last.current.places.some(isNear));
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
  }, [isThere, blind]);
}
