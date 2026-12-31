import { TO_AIM_FOR } from './words.ts';

export interface StopwatchProps {
  runs: boolean;
  /** Where it stood when it stopped the last time, in thousandths of a second. */
  spent: number;
  deck: number;
}

/**
 * Earl's watch: once around is a minute, with a mark at the time to aim for. There are no numbers on
 * it, because somebody who's counting has enough of those.
 */
export function Stopwatch({ runs, spent, deck }: StopwatchProps) {
  const at = (seconds: number, from: number, to: number) => {
    const angle = (seconds / 60) * 2 * Math.PI;
    const point = (far: number) =>
      `${(50 + far * Math.sin(angle)).toFixed(2)},${(54 - far * Math.cos(angle)).toFixed(2)}`;
    return `M${point(from)}L${point(to)}`;
  };
  return (
    <svg className="stopwatch" viewBox="0 0 100 100" aria-hidden="true">
      <path className="stopwatch-crown" d="M44 6h12v8h-12z" />
      <circle className="stopwatch-case" cx="50" cy="54" r="42" />
      <circle className="stopwatch-face" cx="50" cy="54" r="36" />
      {Array.from({ length: 12 }, (_, five) => (
        <path key={five} className="stopwatch-mark" d={at(5 * five, 29, 33)} />
      ))}
      <path className="stopwatch-aim" d={at(TO_AIM_FOR, 25, 34)} />
      {/* A new deck begins at the top again. */}
      <path
        key={deck}
        className="stopwatch-hand"
        data-runs={runs}
        // It isn't there while the count is asked for, and goes on from where it was.
        style={{ animationDelay: `${-spent / 1_000}s` }}
        d="M50 60V26"
      />
      <circle className="stopwatch-pin" cx="50" cy="54" r="3.4" />
    </svg>
  );
}
