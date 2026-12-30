import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import type { Place } from '../../progress/levels.ts';
import { Picture } from '../../story/Picture.tsx';
import { TurnPhone, useUpright } from '../game/TurnPhone.tsx';
import type { PlaceId } from '../../story/art/places/index.ts';
import { PICTURED } from '../pictured.ts';
import '../../story/fonts.css';
import '../game/Game.css';
import './levels.css';

/** What the page is about, for the button that takes the focus as soon as it's there. */
export const ABOUT = 'screen-title';

/**
 * One of the pages between two tables: a picture of where we are with a few words on it, and beside
 * it what there is to know. What to press next is always in the same corner, under the right thumb.
 */
export function Screen({
  place,
  picture = PICTURED[place],
  above,
  title,
  sum,
  note,
  children,
  next,
  reduceMotion,
}: {
  place: Place;
  /** Another picture than the usual one for that place. */
  picture?: PlaceId | undefined;
  /** A small line over the title, such as which level it is. */
  above: string;
  title: string;
  /** Under the title: the few things that matter most. */
  sum?: ReactNode;
  /** A word about the game itself, before everything else. It scrolls along, so it's never in the way. */
  note?: ReactNode;
  children: ReactNode;
  /** The way on. */
  next: ReactNode;
  reduceMotion: boolean | null;
}) {
  const upright = useUpright();
  const words = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  useEffect(() => {
    // As long as the end can't be seen, something says that there's more.
    const seen = new IntersectionObserver(([last]) => setMore(!last!.isIntersecting), {
      root: words.current,
    });
    seen.observe(end.current!);
    return () => seen.disconnect();
  }, []);
  /**
   * The button has the focus and not the words, so the keys that scroll a page have to be told where.
   * Whoever is in the words already has them from the browser.
   */
  const byKey = (event: KeyboardEvent) => {
    const { current } = words;
    const page = 0.8 * current!.clientHeight;
    const by = { PageDown: page, PageUp: -page, ArrowDown: 40, ArrowUp: -40, End: 1e6, Home: -1e6 }[
      event.key
    ];
    if (by === undefined || current!.contains(event.target as Node)) return;
    event.preventDefault();
    current!.scrollBy({ top: by });
  };
  const further = () => {
    const { current } = words;
    current!.scrollBy({ top: 0.8 * current!.clientHeight });
  };
  return (
    <>
      <main
        className={`screen ${reduceMotion ? 'screen-still' : ''}`}
        data-place={place}
        inert={upright}
        onKeyDown={byKey}
      >
        <div className="screen-picture" data-picture={picture}>
          <Picture panel={{ place: picture, shot: 'wide', move: 'still' }} />
        </div>
        <header className="screen-title" id={ABOUT}>
          <p>{above}</p>
          <h1>{title}</h1>
          {sum}
        </header>
        {/* It scrolls when there's a lot in it, so it can have the focus. */}
        <div className="screen-words" ref={words} tabIndex={0} role="region" aria-label={title}>
          {note}
          {children}
          <div ref={end} className="screen-end" />
        </div>
        <footer className="screen-next">
          {more && (
            <button type="button" className="screen-more" onClick={further}>
              <span>More below</span>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M5 9l7 7 7-7" />
              </svg>
            </button>
          )}
          {next}
        </footer>
      </main>
      {upright && <TurnPhone />}
    </>
  );
}

/** A heading with a few lines under it. */
export function Lines({ title, lines }: { title: string; lines: readonly string[] }) {
  return (
    <section>
      <h2>{title}</h2>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
