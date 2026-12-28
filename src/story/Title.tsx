import { useState, type ReactNode } from 'react';
import { useReducedMotion } from './motion.ts';
import { TitleArt } from './TitleArt.tsx';
import { TurnYourPhone } from './TurnYourPhone.tsx';
import { Fitted, PlayerName } from './Words.tsx';
import './story.css';
import './Title.css';

interface TitleProps {
  /** Starts from the beginning. */
  onBegin: () => void;
  /** There's a game to carry on with, and whose it is. */
  carryOn?: { name: string; onCarryOn: () => void };
  /** More buttons, such as Free Play. */
  children?: ReactNode;
  reduceMotion?: boolean | null;
}

/** The first thing anybody sees. It needs nothing but itself: the table may still be loading. */
export function Title({ onBegin, carryOn, children, reduceMotion = null }: TitleProps) {
  const still = useReducedMotion(reduceMotion);
  // Enter is all it takes to start. A finger has no use for that, or for the outline it brings.
  const [keyboard] = useState(() => !window.matchMedia('(pointer: coarse)').matches);
  return (
    <main className="story title" data-motion={still ? 'reduced' : 'full'}>
      <TitleArt />
      <div className="title-words">
        <h1>
          The Long <span>Count</span>
        </h1>
        <p>Hot Springs, 1964. A kitchen table, a deck of cards, and a grudge.</p>
        <div className="title-choices">
          {carryOn && (
            <button
              type="button"
              className="main-choice"
              autoFocus={keyboard}
              onClick={carryOn.onCarryOn}
            >
              <Fitted words={carryOn.name}>
                Carry on, <PlayerName>{carryOn.name}</PlayerName>
              </Fitted>
            </button>
          )}
          <button
            type="button"
            className={carryOn ? undefined : 'main-choice'}
            autoFocus={keyboard && !carryOn}
            onClick={onBegin}
          >
            {carryOn ? 'Start over' : 'Pull up a chair'}
          </button>
          {children}
        </div>
      </div>
      <TurnYourPhone />
    </main>
  );
}
