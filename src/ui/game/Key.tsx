import { useEffect, useEffectEvent, useId, useRef, type ReactNode } from 'react';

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
}

/** Long enough that a slow tap isn't taken for it. In thousandths of a second. */
const HOLD = 450;

/** One of the buttons around the table. */
export function Key(props: KeyProps) {
  const { children, onPress, hotkey, whyNot = null, detail, tell, name, look = '' } = props;
  const holding = useRef(0);
  const held = useRef(false);
  const reason = useId();
  const off = whyNot !== null;
  const words = whyNot || detail;

  // The button can go away under the pointer, and what it said about itself has to go with it.
  const gone = useEffectEvent(() => tell(null));
  useEffect(() => () => gone(), []);

  const letGo = () => {
    clearTimeout(holding.current);
    if (held.current) tell(null);
  };
  const slipAway = () => {
    letGo();
    held.current = false;
  };

  return (
    <button
      type="button"
      className={`key ${look}`}
      aria-disabled={off}
      aria-label={name}
      aria-describedby={reason}
      aria-keyshortcuts={hotkey}
      onClick={() => {
        // Holding a button only explains it.
        if (held.current) held.current = false;
        else if (off) tell(whyNot || null);
        else onPress();
      }}
      onPointerDown={({ pointerType }) => {
        held.current = false;
        if (pointerType === 'mouse') return;
        holding.current = window.setTimeout(() => {
          held.current = true;
          tell(words);
        }, HOLD);
      }}
      onPointerUp={letGo}
      onPointerCancel={slipAway}
      onPointerEnter={({ pointerType }) => pointerType === 'mouse' && tell(words)}
      onPointerLeave={({ pointerType }) => (pointerType === 'mouse' ? tell(null) : slipAway())}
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
