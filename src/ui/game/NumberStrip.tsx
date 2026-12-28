import { useLayoutEffect, useRef, type KeyboardEvent } from 'react';
import type { Question, Strip } from '../../progress/count-check.ts';
import { answerText } from './wording.ts';

interface NumberStripProps {
  question: Question;
  strip: Strip;
  value: number;
  onChange: (value: number) => void;
}

/**
 * A row of numbers to flick or tap. The one in the middle is the answer. The page scrolls it, so
 * it moves the way everything else on the phone does, and nothing moves it but the player.
 */
export function NumberStrip({ question, strip, value, onChange }: NumberStripProps) {
  const { low, high, step } = strip;
  const row = useRef<HTMLDivElement>(null);
  const numbers = Array.from({ length: (high - low) / step + 1 }, (_, at) => low + at * step);
  const at = (value - low) / step;
  const last = numbers.length - 1;

  const width = () => row.current!.firstElementChild!.getBoundingClientRect().width;
  const goTo = (place: number) => {
    const to = Math.min(last, Math.max(0, place));
    row.current!.scrollLeft = to * width();
    onChange(numbers[to]!);
  };

  // It starts wherever it's told to, which for a check is always 0. Turning the phone or changing
  // the window makes the numbers another size, so then it finds its place again.
  const place = useRef(at);
  useLayoutEffect(() => {
    place.current = at;
  }, [at]);
  useLayoutEffect(() => {
    const strip = row.current!;
    const settle = () => (strip.scrollLeft = place.current * width());
    settle();
    strip.focus({ preventScroll: true });
    const resized = new ResizeObserver(settle);
    resized.observe(strip);
    return () => resized.disconnect();
  }, []);

  const byKey = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: at - 1,
      ArrowDown: at - 1,
      ArrowRight: at + 1,
      ArrowUp: at + 1,
      PageDown: at - 5,
      PageUp: at + 5,
      Home: 0,
      End: last,
    };
    const to = moves[event.key];
    if (to === undefined) return;
    event.preventDefault();
    goTo(to);
  };

  return (
    <div className="strip">
      <button
        type="button"
        className="key"
        aria-label="One lower"
        aria-disabled={at === 0}
        onClick={() => goTo(at - 1)}
      >
        −
      </button>
      <div className="strip-window">
        <div
          ref={row}
          className="strip-row"
          role="slider"
          tabIndex={0}
          aria-label="Your answer"
          aria-valuemin={low}
          aria-valuemax={high}
          aria-valuenow={value}
          aria-valuetext={answerText(question, value)}
          onKeyDown={byKey}
          onScroll={({ currentTarget }) => {
            const under = Math.round(currentTarget.scrollLeft / width());
            const number = numbers[Math.min(last, Math.max(0, under))]!;
            if (number !== value) onChange(number);
          }}
        >
          {numbers.map((number, index) => (
            <span
              key={number}
              className={number === value ? 'number chosen' : 'number'}
              onClick={() => goTo(index)}
            >
              {answerText(question, number)}
            </span>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="key"
        aria-label="One higher"
        aria-disabled={at === last}
        onClick={() => goTo(at + 1)}
      >
        +
      </button>
    </div>
  );
}
