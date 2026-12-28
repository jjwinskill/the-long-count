import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import type { Rules } from '../engine/rules.ts';
import { describe } from '../table/describe.ts';
import type { Pace } from '../table/pace.ts';
import { TableScreen } from '../table/table-screen.ts';
import './Table.css';

interface TableProps {
  /** Another set of rules is another table. */
  rules: Rules;
  pace: Pace;
  /** Null follows the computer's own setting. */
  reduceMotion?: boolean | null;
  /** The table is on the page and ready for events. */
  onOpen: (screen: TableScreen) => void;
  /** Whatever goes on top of the table. */
  children?: ReactNode;
}

/** The table, filling the space it's given, with what's on it written out for screen readers. */
export function Table({ rules, pace, reduceMotion = null, onOpen, children }: TableProps) {
  const host = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<TableScreen | null>(null);
  const [lines, setLines] = useState<string[]>([]);
  const [problem, setProblem] = useState<string | null>(null);

  const opened = useEffectEvent((open: TableScreen) => {
    open.setPace(pace);
    open.setReduceMotion(reduceMotion);
    open.listen({ shown: () => setLines(describe(open.shown)) });
    setScreen(open);
    onOpen(open);
  });

  useEffect(() => {
    let open: TableScreen | null = null;
    let gone = false;
    TableScreen.open(host.current!, { rules, pace: 'full' }).then(
      (made) => {
        if (gone) {
          made.destroy();
          return;
        }
        open = made;
        opened(made);
      },
      (error: unknown) => {
        console.error(error);
        if (!gone) setProblem('This browser can’t draw the table.');
      },
    );
    return () => {
      gone = true;
      open?.destroy();
      setScreen(null);
      setLines([]);
    };
  }, [rules]);

  useEffect(() => {
    screen?.setPace(pace);
  }, [screen, pace]);

  useEffect(() => {
    screen?.setReduceMotion(reduceMotion);
  }, [screen, reduceMotion]);

  return (
    <div className="table">
      <div className="table-picture" ref={host} />
      <ul className="table-words" aria-label="On the table">
        {lines.map((line) => (
          <li key={line.split(':')[0]}>{line}</li>
        ))}
      </ul>
      {problem && <p className="table-problem">{problem}</p>}
      {children}
    </div>
  );
}
