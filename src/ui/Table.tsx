import { use, useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import type { Rules } from '../engine/rules.ts';
import type { Money } from '../progress/levels.ts';
import { describe } from '../table/describe.ts';
import type { Pace } from '../table/pace.ts';
import type { Home } from '../table/table-look.ts';
import { NotFetched } from '../table/renderers/open.ts';
import type { Shown } from '../table/shown.ts';
import { TableScreen } from '../table/table-screen.ts';
import { WayOn } from './game/CountCheck.tsx';
import { sound, useHold } from './sound.ts';
import { playTable } from './table-sounds.ts';
import { ToTitle } from './to-title.ts';
import { TryAgain } from './TryAgain.tsx';
import './Table.css';

interface TableProps {
  /** Another set of rules is another table. */
  rules: Rules;
  pace: Pace;
  /** What the bets are written in. Dollars if left out. */
  money?: Money;
  /** On somebody's own table, in a kitchen or a motel, and not in a casino. */
  home?: Home | null;
  /** Null follows the computer's own setting. */
  reduceMotion?: boolean | null;
  /** Writes on every card what it counts. */
  cardValues?: boolean;
  /** Holds everything where it is. */
  paused?: boolean;
  /** The table is on the page and ready for events. */
  onOpen: (screen: TableScreen) => void;
  /** A tap on the table itself, and not on anything that's on top of it. */
  onTap?: () => void;
  /** Whatever goes on top of the table. */
  children?: ReactNode;
}

/** The table, filling the space it's given, with what's on it written out for screen readers. */
export function Table(props: TableProps) {
  const { rules, pace, reduceMotion = null, cardValues = false, paused = false } = props;
  const { money, home = null, onOpen, onTap, children } = props;
  const host = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<TableScreen | null>(null);
  // A copy, because the screen's own is ahead of what has landed while a card is moving.
  const [landed, setLanded] = useState<Shown | null>(null);
  const [problem, setProblem] = useState<'not drawn' | 'not there' | null>(null);

  const opened = useEffectEvent((open: TableScreen) => {
    open.setPace(pace);
    open.setReduceMotion(reduceMotion);
    const land = () => setLanded(structuredClone(open.shown));
    open.listen({ shown: land });
    // A table that's already in progress, or a new one, is on the screen without anything having moved.
    open.onShowNow(land);
    setScreen(open);
    playTable(open, sound);
    onOpen(open);
    land();
    // The table is up, so now there's time to fetch the recordings.
    sound.load();
  });

  useEffect(() => {
    let open: TableScreen | null = null;
    let gone = false;
    TableScreen.open(host.current!, { rules, pace: 'full', money, home }).then(
      (made) => {
        if (gone) {
          made.destroy();
          return;
        }
        open = made;
        opened(made);
      },
      (error: unknown) => {
        const isNotThere = error instanceof NotFetched;
        // In the browser's own words, which say what file it was.
        console.error(isNotThere ? error.cause : error);
        if (!gone) setProblem(isNotThere ? 'not there' : 'not drawn');
      },
    );
    return () => {
      gone = true;
      open?.destroy();
      setScreen(null);
      setLanded(null);
    };
  }, [rules, money, home]);

  useEffect(() => {
    screen?.setPace(pace);
  }, [screen, pace]);

  useEffect(() => {
    screen?.setReduceMotion(reduceMotion);
  }, [screen, reduceMotion]);

  useEffect(() => {
    screen?.setCardValues(cardValues);
  }, [screen, cardValues]);

  useEffect(() => {
    screen?.setPaused(paused);
  }, [screen, paused]);
  useHold('table', paused);

  const lines = landed ? describe(landed, cardValues, money) : [];

  return (
    <div className="table">
      <div className="table-picture" ref={host} onPointerDown={onTap} />
      <ul className="table-words" aria-label="On the table">
        {lines.map((line) => (
          <li key={line.split(':')[0]}>{line}</li>
        ))}
      </ul>
      {problem && (
        <div className="table-problem">{problem === 'not there' ? <NotThere /> : <NotDrawn />}</div>
      )}
      {children}
    </div>
  );
}

function NotThere() {
  return (
    <>
      <h2>The table didn’t load</h2>
      <p>Check your connection. What’s saved is right where you left it.</p>
      <TryAgain />
    </>
  );
}

/** Nothing on this page can help with that, so there's only the way back. */
function NotDrawn() {
  const toTitle = use(ToTitle);
  return (
    <>
      <h2>This browser can’t draw the table</h2>
      <p>
        A newer version of it might, or another browser. What’s saved is right where you left it.
      </p>
      {toTitle && (
        <WayOn focus onClick={toTitle}>
          To the title
        </WayOn>
      )}
    </>
  );
}
