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
  /** Straight to a table, without any story. */
  onFreePlay?: () => void;
  /** One deck against the clock, and the best time so far, as it's written. */
  deck?: { best: string | null; onDeck: () => void };
  /** Into the middle of the story, for somebody whose game is gone. */
  onReno?: () => void;
  /** The lessons so far, for somebody who has had any. */
  onLessons?: () => void;
  onSettings?: () => void;
  /** The page about the game, and whether it opens in a tab of its own, so that this one stays. */
  about?: { address: string; beside: boolean };
  /** Something that has to be known before going on. */
  children?: ReactNode;
  reduceMotion?: boolean | null;
}

/** The first thing anybody sees. It needs nothing but itself: the table may still be loading. */
export function Title({
  onBegin,
  carryOn,
  onFreePlay,
  deck,
  onReno,
  onLessons,
  onSettings,
  about,
  children,
  reduceMotion = null,
}: TitleProps) {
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
            className={carryOn ? 'title-other' : 'main-choice'}
            autoFocus={keyboard && !carryOn}
            aria-describedby={onFreePlay && !carryOn ? 'title-story' : undefined}
            onClick={onBegin}
          >
            {carryOn ? 'Start over' : 'Pull up a chair'}
            {onFreePlay && !carryOn && (
              <small id="title-story" aria-hidden="true">
                The story, with lessons
              </small>
            )}
          </button>
          {onFreePlay && (
            <button
              type="button"
              className={deck ? 'title-half' : undefined}
              aria-describedby="title-free"
              onClick={onFreePlay}
            >
              Free Play
              <small id="title-free" aria-hidden="true">
                Any table you like
              </small>
            </button>
          )}
          {deck && (
            <button
              type="button"
              className="title-half"
              aria-describedby="title-deck"
              onClick={deck.onDeck}
            >
              One deck
              <small id="title-deck" aria-hidden="true">
                {deck.best === null ? 'Against the clock' : `Your best: ${deck.best}`}
              </small>
            </button>
          )}
          {onReno && (
            <button
              type="button"
              className="title-other"
              aria-describedby="title-reno"
              onClick={onReno}
            >
              Begin in Reno
              <small id="title-reno" aria-hidden="true">
                If you’ve finished Hot Springs
              </small>
            </button>
          )}
          {onLessons && (
            <button type="button" className="title-other" onClick={onLessons}>
              Lessons
            </button>
          )}
          {children}
        </div>
      </div>
      {onSettings && (
        <button type="button" className="title-settings" aria-label="Settings" onClick={onSettings}>
          <SettingsIcon />
        </button>
      )}
      {about && (
        <a
          className="title-about"
          href={about.address}
          {...(about.beside && { target: '_blank', rel: 'noreferrer' })}
        >
          About
        </a>
      )}
      <TurnYourPhone />
    </main>
  );
}

/** The same three sliders as at the table. */
function SettingsIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h9m5 0h2M4 12h2m5 0h9M4 17h7m5 0h4" />
      <circle cx="15.5" cy="7" r="2.2" />
      <circle cx="8.5" cy="12" r="2.2" />
      <circle cx="13.5" cy="17" r="2.2" />
    </svg>
  );
}
