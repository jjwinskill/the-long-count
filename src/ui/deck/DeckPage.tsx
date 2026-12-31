import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
} from 'react';
import { stripFor } from '../../progress/count-check.ts';
import { cardText } from '../../table/describe.ts';
import { loadFonts } from '../../table/draw/fonts.ts';
import { CardsAgain, FlickedAnswer, TypedAnswer, WayOn } from '../game/CountCheck.tsx';
import { KeySign, useSince } from '../game/Key.tsx';
import { isUpright, TurnPhone, useUpright } from '../game/TurnPhone.tsx';
import { useLeftoverPresses } from '../game/use-leftover-presses.ts';
import { verdictText } from '../game/wording.ts';
import { Teacher } from '../lessons/Teacher.tsx';
import type { BestTime } from '../../progress/best-time.ts';
import { useBestTime } from '../best-time.ts';
import { sound } from '../sound.ts';
import { StorySound } from '../StorySound.tsx';
import { DeckCard } from './DeckCard.tsx';
import { DeckGame } from './deck-game.ts';
import { Stopwatch } from './Stopwatch.tsx';
import {
  beforeText,
  goOnText,
  HOW_IT_GOES,
  lastCardText,
  PUT_AWAY,
  QUESTIONS,
  standingText,
  TIME_NOT_KEPT,
  timeText,
  waitsText,
} from './words.ts';
import '../../story/fonts.css';
import '../game/Game.css';
import '../lessons/Teaching.css';
import './deck.css';

/** One deck, and nothing but numbers between −20 and +20. */
const DECKS = 1;
/** By now anybody has seen what the first button is for, in thousandths of a second. */
const SEEN = 700;
/** So many of the cards that are face up are really there. The others are under them. */
const LAST_FEW = 3;

export interface DeckPageProps {
  /** Settles the order of the cards. Asked for anew for every deck, and never the same twice. */
  drawSeed: () => number;
  /** The best time so far, and where a better one is kept. */
  time: BestTime;
  reduceMotion: boolean | null;
  /** In the Story this is on the way to the next thing, and otherwise the way back. */
  inStory: boolean;
  onDone: () => void;
}

/**
 * One deck against the clock. The player turns the cards, gives the count when Earl asks, and hears
 * how long it took. Nothing about it is part of a saved game, and nobody has to be fast or right.
 */
export function DeckPage({ drawSeed, time, reduceMotion, inStory, onDone }: DeckPageProps) {
  const [game] = useState(
    () => new DeckGame({ drawSeed, best: time, now: () => performance.now() }),
  );
  const view = useSyncExternalStore(game.subscribe, () => game.view);
  const { number, faceUp, turns, runs, asks, verdict, looksAgain, end } = view;
  const [answer, setAnswer] = useState(0);
  const [ready, setReady] = useState(false);
  const best = useBestTime(time);
  const upright = useUpright();
  const phone = useIsPhone();
  const button = useRef<HTMLButtonElement>(null);
  const isFresh = faceUp.length === 0;
  const there = useSince(ready && isFresh);

  useEffect(() => {
    // Whatever is written on the cards is drawn with them. Without the fonts it's another letter.
    const show = () => setReady(true);
    void loadFonts().then(show, show);
    sound.load();
  }, []);

  /** `at` is when the finger or the key went down. A slow phone may only hear of it later. */
  const turn = (at: number) => {
    if (!ready || upright) return;
    // A press that was meant for whatever was here before doesn't start the clock.
    if (isFresh && at - there.current < SEEN) return;
    if (!game.turn()) return;
    sound.play('card lands');
    setAnswer(0);
  };

  // Whoever can't see the cards can't count them.
  useEffect(() => {
    const look = () => {
      if (document.hidden || isUpright()) game.leave();
    };
    document.addEventListener('visibilitychange', look);
    window.addEventListener('resize', look);
    return () => {
      document.removeEventListener('visibilitychange', look);
      window.removeEventListener('resize', look);
    };
  }, [game]);

  /** A key that turned a card. Its button would hear of it too, and turn another one. */
  const byKey = useRef(false);
  const pressed = useEffectEvent((event: KeyboardEvent) => {
    if (!turns || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!['Enter', ' ', 'ArrowRight'].includes(event.key)) return;
    // The other buttons still do what's written on them.
    const on = event.target instanceof Element ? event.target.closest('button') : null;
    if (on && on !== button.current) return;
    event.preventDefault();
    byKey.current = true;
    // Holding a key down is one press, however long it lasts.
    if (!event.repeat) turn(event.timeStamp);
  });
  useEffect(() => {
    const down = (event: KeyboardEvent) => pressed(event);
    const up = () => (byKey.current = false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);
  // Whoever turns cards as fast as they can is a card or two ahead when the question comes.
  useLeftoverPresses(turns && !isFresh, true);

  // The button is there again after a stop, and it's what the keyboard was on before.
  useEffect(() => {
    if (turns) button.current?.focus({ preventScroll: true });
  }, [turns, number]);

  const top = faceUp.at(-1);
  const answering = {
    question: 'running count',
    strip: stripFor('running count', DECKS),
    value: answer,
    onChange: setAnswer,
    onAnswer: (given: number) => game.answer(given),
  } as const;

  return (
    <>
      <main
        className={`deck ${reduceMotion ? 'game-still' : ''}`}
        data-still={reduceMotion ? '' : undefined}
        inert={upright}
        // As soon as a finger is down, and wherever that is. A click comes a moment later.
        onPointerDown={({ target, button: which, timeStamp }) => {
          if (isFresh || which !== 0) return;
          const on = (target as Element).closest('button');
          if (!on || on === button.current) turn(timeStamp);
        }}
      >
        <div className="deck-table" data-turned={faceUp.length}>
          <div
            className="deck-down"
            // As high as the cards that are left in it.
            style={{ '--left': deckHeight(52 - faceUp.length) } as CSSProperties}
            hidden={faceUp.length === 52}
          >
            {ready && <DeckCard card={null} />}
          </div>
          <div className="deck-up">
            {ready &&
              faceUp.slice(-LAST_FEW).map((card, at, few) => {
                const place = faceUp.length - few.length + at;
                return (
                  <div
                    key={`${number} ${place}`}
                    className="deck-card"
                    style={{ rotate: `${lean(place)}deg` }}
                  >
                    <DeckCard card={card} />
                  </div>
                );
              })}
          </div>
        </div>

        <div className="deck-side">
          <header>
            <Teacher who="earl" place="kitchen" waits={!isFresh && !end} />
            <h1>A deck against the clock</h1>
            {/* At its end in the Story, the way on is below. */}
            {!(inStory && end) && (
              <WayOn quiet onClick={onDone}>
                {inStory ? 'Skip this' : 'To the title'}
              </WayOn>
            )}
          </header>

          <div className="deck-middle">
            {isFresh && (
              <div className="deck-before">
                <p className="deck-says">“{view.wasGone ? PUT_AWAY : HOW_IT_GOES}”</p>
                <ul>
                  {beforeText(best).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              </div>
            )}
            {turns && !isFresh && (
              <>
                <Stopwatch runs={runs} spent={view.spent} deck={number} />
                {!runs && <p className="deck-says">“{goOnText(view)}”</p>}
              </>
            )}
            {(asks !== null || looksAgain) && (
              <section
                className={`check deck-check ${looksAgain ? 'check-wrong' : ''}`}
                aria-labelledby="deck-asks"
              >
                <h2 id="deck-asks">{asks ? QUESTIONS[asks] : verdictText(verdict!, DECKS)}</h2>
                {asks !== null &&
                  (phone ? <FlickedAnswer {...answering} /> : <TypedAnswer {...answering} />)}
                {looksAgain && (
                  <CardsAgain
                    verdict={verdict!}
                    paused={upright}
                    after="Go on"
                    note={null}
                    isSaid
                    onDone={() => game.goOn()}
                  />
                )}
              </section>
            )}
            {end && (
              <div className="deck-result">
                <p className="deck-time" data-kept={end.result.right}>
                  {timeText(end.result.tenths)}
                </p>
                <p>{standingText(end)}</p>
                <p className="deck-last">{lastCardText(end.result)}</p>
                {!time.isKept && end.result.right && <p className="deck-last">{TIME_NOT_KEPT}</p>}
              </div>
            )}
          </div>

          {turns && (
            <button
              ref={button}
              type="button"
              className="key key-gold deck-turn"
              aria-disabled={!ready}
              onClick={({ detail, timeStamp }) => {
                // A finger has turned one already, and so has a key. What's left is a screen reader,
                // and the first card, which waits for a whole press.
                if (byKey.current || (detail > 0 && !isFresh)) return;
                turn(timeStamp);
              }}
            >
              {isFresh ? 'Turn the first card' : 'Next card'}
              {!phone && <KeySign of="Space" />}
            </button>
          )}
          {end && (
            <footer>
              {inStory ? (
                <>
                  <WayOn onClick={() => game.shuffle()} quiet>
                    Another deck
                  </WayOn>
                  <WayOn focus onClick={onDone}>
                    Go on
                  </WayOn>
                </>
              ) : (
                <WayOn focus onClick={() => game.shuffle()}>
                  Another deck
                </WayOn>
              )}
            </footer>
          )}
        </div>
        {/* Each card as it's turned, and then what's asked and what came of it. */}
        <p className="unseen" role="status">
          {top && !end && !looksAgain && `${cardText(top)}. `}
          {asks && QUESTIONS[asks]}
          {looksAgain && verdictText(verdict!, DECKS)}
          {end &&
            `${timeText(end.result.tenths)}. ${standingText(end)} ${lastCardText(end.result)}`}
        </p>
      </main>
      {/* Turned while the clock runs, the deck is put away at this very moment. */}
      {upright && <TurnPhone waits={waitsText(runs || view.wasGone)} />}
      <StorySound place="kitchen" />
    </>
  );
}

/** Nobody lays cards down perfectly straight. In degrees. */
const lean = (place: number) => [-2.4, 1.6, -0.8, 2.6, -1.6, 0.6, 1.9, -2.1][place % 8]!;

/** In pixels. A deck of 52 is about a sixth as high as a card is wide. */
const deckHeight = (cards: number) => `${(cards / 52) * 16}px`;

/** As at a table: a window that's low or narrow gets the strip to flick. */
function useIsPhone(): boolean {
  const small = () => Math.min(window.innerWidth, window.innerHeight) < 520;
  const [is, setIs] = useState(small);
  useEffect(() => {
    const look = () => setIs(small());
    window.addEventListener('resize', look);
    return () => window.removeEventListener('resize', look);
  }, []);
  return is;
}
