import { Fragment, useLayoutEffect, useRef, type ReactNode } from 'react';

/** The player's name, always as plain text and never able to turn the words around it backward. */
export function PlayerName({ children }: { children: string }) {
  return <bdi className="player-name">{children}</bdi>;
}

/** A line with the player's name filled in, and quotes that curl. */
export function Words({ text, name }: { text: string; name: string }) {
  return curled(text)
    .split('{name}')
    .map((part, index) => (
      <Fragment key={index}>
        {index > 0 && <PlayerName>{name}</PlayerName>}
        {part}
      </Fragment>
    ));
}

function curled(text: string): string {
  return text
    .replace(/(^|[\s(])"/g, '$1“')
    .replaceAll('"', '”')
    .replaceAll("'", '’');
}

/** The smallest a line is ever shown, for a name with twenty of the widest letters there are. */
const SMALLEST = 11;

/**
 * Makes the words inside a box small enough to fit it. Ordinary lines always fit as they are, so
 * this only does something for a very wide name.
 */
export function useFit<Box extends HTMLElement = HTMLDivElement>(
  words: string,
  smallest = SMALLEST,
) {
  const box = useRef<Box>(null);
  useLayoutEffect(() => {
    const element = box.current;
    if (!element) return;
    const fit = () => {
      element.style.fontSize = '';
      let size = parseFloat(getComputedStyle(element).fontSize);
      while (size > smallest && overflows(element)) {
        size -= 1;
        element.style.fontSize = `${size}px`;
      }
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(element);
    // A typeface that turns up late has letters of another width.
    let gone = false;
    void document.fonts.ready.then(() => !gone && fit());
    return () => {
      gone = true;
      watch.disconnect();
    };
  }, [words, smallest]);
  return box;
}

const overflows = (box: HTMLElement) =>
  box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1;

/** Words on a button, which has less room than a line: it goes smaller still. */
export function Fitted({ words, children }: { words: string; children: ReactNode }) {
  return (
    <span className="fitted" ref={useFit<HTMLSpanElement>(words, 6)}>
      {children}
    </span>
  );
}
