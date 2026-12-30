import { useEffect, useEffectEvent, useId, useRef, type ReactNode, type RefObject } from 'react';
import { isMouseStill } from './mouse.ts';
import { beganElsewhere } from './taps.ts';

interface KeyProps {
  children: ReactNode;
  onPress: () => void;
  /**
   * Shown in the corner on a desktop, with its sign if it has one. The name is what a screen reader
   * says, so it's never the sign. The key itself is handled in `Game.tsx`.
   */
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
  /** It can't be taken back, so quick taps that were meant for what was there before don't count. */
  careful?: boolean;
}

/** Long enough that a slow tap isn't taken for it. In thousandths of a second. */
const HOLD = 450;

/** By now anyone has seen that there's another button, so a tap on it is meant. */
const SEEN = 1000;

/** What's printed on the keys that aren't a letter or a number, by their names in ARIA. */
const SIGNS: Readonly<Record<string, string>> = {
  Enter: '⏎',
  Backspace: '⌫',
  Escape: 'Esc',
  Plus: '+',
  '-': '−',
};

/**
 * The sign of a key, for those who see it. The style draws it, so that it's no part of what's written
 * on the button: somebody who works the page by voice says what's written there.
 */
export function KeySign({ of }: { of: string }) {
  return <kbd aria-hidden="true" data-sign={SIGNS[of] ?? of} />;
}

type Tell = KeyProps['tell'];

/**
 * What each note says now, by the function that shows it. `by` is the ID of the button that said it,
 * or null when a key on the keyboard was refused.
 */
const notes = new WeakMap<Tell, { text: string; by: string | null }>();

/** Shows a note that goes away by itself as soon as it's no longer so. Null takes away what's there. */
export function note(tell: Tell, text: string | null, by: string | null = null): void {
  if (text === null) notes.delete(tell);
  else notes.set(tell, { text, by });
  tell(text);
}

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
  /** A mouse is on it that hasn't moved since before the button was there. */
  const waits = useRef(false);
  const reason = useId();
  const off = whyNot !== null;
  const words = whyNot || detail;

  const since = useSince(!off);

  const say = (text: string | null) => note(tell, text, reason);

  // The button can go away under the pointer, and what it said about itself has to go with it.
  const gone = useEffectEvent(() => say(null));
  useEffect(() => () => gone(), []);

  // It can also change under the pointer, and a reason must not be there any longer than it's so.
  const said = useRef(words);
  const changed = useEffectEvent(() => {
    const now = notes.get(tell);
    if (now?.by === reason) say(words);
    else if (now?.by === null && now.text === said.current && words !== said.current) say(null);
    said.current = words;
  });
  useEffect(() => changed(), [words]);

  const letGo = () => {
    clearTimeout(holding.current);
    if (held.current !== Infinity) return;
    held.current = performance.now();
    say(null);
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
        if (off) {
          say(whyNot || null);
          return;
        }
        // A click by keyboard has no count, and is always meant.
        const meant =
          !careful ||
          event.detail === 0 ||
          performance.now() - since.current > SEEN ||
          !beganElsewhere(event.currentTarget);
        say(meant ? null : 'Tap once more if you meant it.');
        if (meant) onPress();
      }}
      onPointerDown={({ pointerType }) => {
        held.current = -Infinity;
        if (pointerType === 'mouse') return;
        holding.current = window.setTimeout(() => {
          held.current = Infinity;
          say(words);
        }, HOLD);
      }}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      // Whoever clicks a chip and then presses Enter wants to deal, and not to press a chip again. So
      // a click doesn't take the focus, as in Safari, and doesn't leave it on another button either.
      onMouseDown={(event) => {
        event.preventDefault();
        const { activeElement } = document;
        // A screen reader clicks on the button that has it, and there it stays.
        if (activeElement === event.currentTarget) return;
        if (activeElement instanceof HTMLButtonElement) activeElement.blur();
      }}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'mouse') return;
        // A button that turned up under it has nothing to say yet: nobody has pointed at it.
        waits.current = isMouseStill(event);
        if (!waits.current) say(words);
      }}
      onPointerMove={(event) => {
        if (!waits.current || isMouseStill(event)) return;
        waits.current = false;
        say(words);
      }}
      onPointerLeave={({ pointerType }) => {
        waits.current = false;
        if (pointerType === 'mouse') say(null);
        else letGo();
      }}
      onFocus={({ target }) => target.matches(':focus-visible') && say(words)}
      onBlur={() => say(null)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {children}
      {hotkey && <KeySign of={hotkey} />}
      <span id={reason} hidden>
        {words}
      </span>
    </button>
  );
}

/** When something was last there, or became so. For buttons that turn up under a finger. */
export function useSince(there: boolean): RefObject<number> {
  const since = useRef(Infinity);
  useEffect(() => {
    since.current = there ? performance.now() : Infinity;
  }, [there]);
  return since;
}
