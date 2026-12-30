import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useSince } from './game/Key.tsx';
import { listed } from './levels/listed.ts';
import { SoundSettings } from './SoundSettings.tsx';
import './game/Game.css';

/** The parts of the settings that end below the edge of the window, by their `data-part`. */
function notSeen(dialog: HTMLElement): HTMLElement[] {
  const edge = dialog.getBoundingClientRect().bottom;
  return [...dialog.querySelectorAll<HTMLElement>('[data-part]')].filter(
    (part) => part.getBoundingClientRect().bottom > edge + 1,
  );
}

/**
 * What's behind the settings button: whatever this table or this page has to set, and then the
 * sound. Each part has a name in `data-part`, for when it's below the edge of the window.
 */
export function SettingsDialog({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [below, setBelow] = useState<readonly string[]>([]);
  const since = useSince(true);
  useEffect(() => {
    const { current } = dialog;
    current!.showModal();
    // On a phone it doesn't all fit. As long as the end can't be seen, something says what's there.
    const look = () => {
      const names = notSeen(current!).map((part) => part.dataset.part!);
      setBelow((before) => (String(before) === String(names) ? before : names));
    };
    const sizes = new ResizeObserver(look);
    sizes.observe(current!);
    sizes.observe(current!.firstElementChild!);
    current!.addEventListener('scroll', look);
    return () => {
      sizes.disconnect();
      current!.removeEventListener('scroll', look);
    };
  }, []);
  /** On to the next part that isn't there yet, with the keyboard too. */
  const goOn = () => {
    const { current } = dialog;
    const top = current!.querySelector('header')!.getBoundingClientRect().bottom;
    const parts = notSeen(current!);
    const next = parts.find((part) => part.getBoundingClientRect().top > top + 8) ?? parts.at(-1);
    if (!next) return;
    next.querySelector<HTMLElement>('input:checked, input, button')?.focus({ preventScroll: true });
    current!.scrollBy({ top: next.getBoundingClientRect().top - top - 4 });
  };
  return (
    <dialog
      ref={dialog}
      className="settings"
      aria-labelledby="settings-title"
      onClose={onClose}
      // A click on the dialog itself, and not on anything in it, is a click beside it. The second
      // half of a double tap on the button that opened it is one too.
      onClick={({ target, currentTarget }) => {
        const beside = target === currentTarget && performance.now() - since.current > 400;
        if (beside) currentTarget.close();
      }}
    >
      <form method="dialog">
        <header>
          <h2 id="settings-title">{title}</h2>
          <button type="submit" className="key key-gold">
            Done
          </button>
        </header>
        {children}
        <div className="settings-sound" data-part="sound">
          <SoundSettings />
        </div>
        {below.length > 0 && (
          <button type="button" className="settings-more" onClick={goOn}>
            <span>More below: {listed(below)}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M5 9l7 7 7-7" />
            </svg>
          </button>
        )}
      </form>
    </dialog>
  );
}
