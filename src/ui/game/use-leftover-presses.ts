import { useEffect, useRef } from 'react';

/** With no longer than this between them, presses are one run, as in `taps.ts`. In milliseconds. */
const PAUSE = 900;
/** Presses this near each other are in one place, in pixels. */
const NEAR = 40;
/** Nobody taps on for longer than this without having seen that there's something else now. */
const LONGEST = 4_000;

/** What's different when it comes by surprise, in the middle of a run of presses. */
const SURPRISE = {
  /** Nobody can have seen it yet, so until then a press anywhere is one of them. */
  blind: 300,
  /** The run goes on for as long as the presses keep their rhythm, give or take a half. */
  pause: (gap: number) => Math.min(PAUSE, Math.max(450, gap * 1.5)),
  longest: 1_500,
};

/** The keys that read a scene and turn a card. */
const KEYS = ['Enter', ' ', 'ArrowRight', 'Escape'];

/** Where a finger or a mouse button went down, and whether that was still one of the run. */
interface Down {
  at: number;
  x: number;
  y: number;
  isLeftover: boolean;
}

/**
 * Whoever reads a scene with one press after another presses once too often at the end of it, and
 * the table underneath would take that for a bet, with the money that they've just been lent. So for
 * as long as the run of presses goes on, in the same place or with the keys that read a scene, they
 * do nothing. Anything else is meant, and works at once. Somebody with two thumbs has two places.
 *
 * A finger that was down already when something new came is one of them however long it stays: the
 * browser only says that it was a click when it's lifted, and gives it to whatever is there by then.
 *
 * `bySurprise` is for something that nobody sees coming, such as a question between two cards.
 */
export function useLeftoverPresses(isThere: boolean, bySurprise = false): void {
  const run = useRef({
    /** When the last press was. */
    at: -Infinity,
    /** From the start of that one back to the start of the one before it. */
    gap: PAUSE,
    start: -Infinity,
    downs: [] as Down[],
    /** The key that's held down. */
    held: null as string | null,
  });

  // While it's there: when and where it was pressed last.
  useEffect(() => {
    if (!isThere) return;
    const now = run.current;
    const begins = () => {
      now.at = performance.now();
      now.gap = now.at - now.start;
      now.start = now.at;
    };
    const pointerDown = ({ clientX: x, clientY: y }: PointerEvent) => {
      begins();
      now.downs = [...now.downs.slice(-9), { at: now.at, x, y, isLeftover: true }];
    };
    const keyDown = ({ key, repeat }: KeyboardEvent) => {
      if (repeat) return;
      begins();
      now.held = key;
    };
    const keyUp = () => (now.held = null);
    const click = ({ detail }: MouseEvent) => {
      // A screen reader only sends the click, and that has no count.
      if (detail === 0) begins();
      else now.at = performance.now();
    };
    const listen = { capture: true };
    window.addEventListener('pointerdown', pointerDown, listen);
    window.addEventListener('keydown', keyDown, listen);
    window.addEventListener('keyup', keyUp, listen);
    window.addEventListener('click', click, listen);
    return () => {
      window.removeEventListener('pointerdown', pointerDown, listen);
      window.removeEventListener('keydown', keyDown, listen);
      window.removeEventListener('keyup', keyUp, listen);
      window.removeEventListener('click', click, listen);
    };
  }, [isThere]);

  // And right after it.
  useEffect(() => {
    const now = run.current;
    if (isThere || now.at === -Infinity) return;
    const since = performance.now();
    const over = since + (bySurprise ? SURPRISE.longest : LONGEST);
    const pause = bySurprise ? SURPRISE.pause(now.gap) : PAUSE;
    const from = now.at - PAUSE;
    let isOver = false;
    const goesOn = () => {
      const time = performance.now();
      return !isOver && time - now.at < pause && time < over;
    };
    const drop = (event: Event) => {
      event.preventDefault();
      event.stopImmediatePropagation();
      now.at = performance.now();
    };
    const isNear = (event: MouseEvent, { x, y }: Down) =>
      Math.hypot(event.clientX - x, event.clientY - y) < NEAR;
    const pointerDown = (event: PointerEvent) => {
      const at = performance.now();
      const isTooSoon = bySurprise && at - since < SURPRISE.blind;
      const isInPlace = now.downs.some((down) => down.at > from && isNear(event, down));
      const isLeftover = goesOn() && (isTooSoon || isInPlace);
      const down = { at, x: event.clientX, y: event.clientY, isLeftover };
      now.downs = [...now.downs.slice(-9), down];
      if (isLeftover) drop(event);
      else isOver = true;
    };
    const keyDown = (event: KeyboardEvent) => {
      const isHeld = event.repeat && event.key === now.held;
      if (KEYS.includes(event.key) && (isHeld || goesOn())) drop(event);
      else if (event.key !== 'Shift') isOver = true;
    };
    const keyUp = () => (now.held = null);
    const click = (event: MouseEvent) => {
      const down = now.downs.findLast((down) => isNear(event, down));
      if (event.detail === 0 ? goesOn() : down?.isLeftover) drop(event);
    };
    const listen = { capture: true };
    window.addEventListener('pointerdown', pointerDown, listen);
    window.addEventListener('keydown', keyDown, listen);
    window.addEventListener('keyup', keyUp, listen);
    window.addEventListener('click', click, listen);
    return () => {
      window.removeEventListener('pointerdown', pointerDown, listen);
      window.removeEventListener('keydown', keyDown, listen);
      window.removeEventListener('keyup', keyUp, listen);
      window.removeEventListener('click', click, listen);
    };
  }, [isThere, bySurprise]);
}
