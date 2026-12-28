import { useEffect, useEffectEvent, useId, useRef, type MouseEvent, type ReactNode } from 'react';
import { tappingSinceBefore } from './taps.ts';

interface KeyProps {
  children: ReactNode;
  onPress: () => void;
  /** Shown in the corner on a desktop. The key itself is handled in `Game.tsx`. */
  hotkey?: string;
  /**
   * Why it can't be pressed now, or an empty text when that goes without saying. It can still have
   * the focus, so that a player with a keyboard doesn't lose their place while cards are dealt.
   */
  whyNot?: string | null;
  /** What it does. Shown on hovering over it, on moving to it by keyboard, and on holding it. */
  detail: string;
  tell: (text: string | null) => void;
  /** What a screen reader calls it, when that isn't what's written on it. */
  name?: string;
  look?: string;
  /** It can't be taken back, so quick taps that began before it was there aren't meant for it. */
  careful?: boolean;
}

/** Long enough that a slow tap isn't taken for it. In thousandths of a second. */
const HOLD = 450;

/** One of the buttons around the table. */
export function Key(props: KeyProps) {
  const {
    children,
    onPress,
    hotkey,
    whyNot = null,
    detail,
    tell,
    name,
    look = '',
    careful,
  } = props;
  const holding = useRef(0);
  /** When it was let go of after being held. Before that it's never, and while it's held it's later. */
  const held = useRef(-Infinity);
  const reason = useId();
  const off = whyNot !== null;
  const words = whyNot || detail;

  const isStray = useStrayTaps(!off);

  // The button can go away under the pointer, and what it said about itself has to go with it.
  const gone = useEffectEvent(() => tell(null));
  useEffect(() => () => gone(), []);

  const letGo = () => {
    clearTimeout(holding.current);
    if (held.current !== Infinity) return;
    held.current = performance.now();
    tell(null);
  };

  return (
    <button
      type="button"
      className={`key ${look}`}
      aria-disabled={off}
      aria-label={name}
      aria-describedby={reason}
      aria-keyshortcuts={hotkey}
      onClick={(event) => {
        // Holding a button only explains it. The click comes right after letting go.
        if (performance.now() - held.current < HOLD) return;
        if (careful && isStray(event)) return;
        if (off) tell(whyNot || null);
        else onPress();
      }}
      onPointerDown={({ pointerType }) => {
        held.current = -Infinity;
        if (pointerType === 'mouse') return;
        holding.current = window.setTimeout(() => {
          held.current = Infinity;
          tell(words);
        }, HOLD);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && tell(words)}
      onPointerLeave={({ pointerType }) => (pointerType === 'mouse' ? tell(null) : letGo())}
      onFocus={({ target }) => target.matches(':focus-visible') && tell(words)}
      onBlur={() => tell(null)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
      {hotkey && <kbd aria-hidden="true">{hotkey}</kbd>}
      <span id={reason} hidden>
        {words}
      </span>
    </button>
  );
}

/** Tells whether a click is one of a run of quick taps that began before the button was there. */
export function useStrayTaps(there: boolean): (event: MouseEvent) => boolean {
  const since = useRef(Infinity);
  useEffect(() => {
    since.current = there ? performance.now() : Infinity;
  }, [there]);
  // A click by keyboard has no place, and is never one of those.
  return ({ detail }) => detail > 0 && tappingSinceBefore(since.current);
}
