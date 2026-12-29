import { useEffect, useEffectEvent, useRef, type RefObject } from 'react';

/**
 * Buttons come and go. When the one that has the focus goes, the focus moves to the ones that are
 * there now: the gold one, such as Deal, if that's what there is to press. For a play it's all of
 * them together, so that pressing Enter once too often doesn't play a hand.
 */
export function useFocus(
  group: RefObject<HTMLDivElement | null>,
  to: 'gold' | 'all',
  paused: boolean,
): void {
  const last = useRef<Element | null>(null);
  const move = useEffectEvent(() => {
    if (paused || document.activeElement !== document.body) return;
    const all = group.current;
    const one = to === 'all' ? null : all?.querySelector('.key-gold');
    (one instanceof HTMLElement ? one : all)?.focus({ preventScroll: true });
  });
  useEffect(() => {
    const focused = ({ target }: FocusEvent) => {
      last.current = target instanceof Element ? target : null;
    };
    // The first key that isn't for moving around: from now on there's a place to show.
    const pressed = ({ key }: KeyboardEvent) => {
      if (!last.current && key !== 'Tab') move();
    };
    window.addEventListener('focusin', focused);
    window.addEventListener('keydown', pressed);
    return () => {
      window.removeEventListener('focusin', focused);
      window.removeEventListener('keydown', pressed);
    };
  }, []);
  // Any change can take a button away. A player who left the buttons by themselves is left alone.
  useEffect(() => {
    if (last.current && !last.current.isConnected) move();
  });
}
